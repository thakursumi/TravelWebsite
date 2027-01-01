import { db } from '../database/db';
import { createNotification, logLeadActivity, notifyActiveAdmins } from './crmWorkflow';
import { dispatchEmail } from './providers';

interface JobRow {
  id: number;
  workflow_key: string | null;
  job_type: string;
  payload_json: string;
  attempts: number;
  max_attempts: number;
}

export function scanDueTasks(): { dueNotified: number; overdueNotified: number } {
  const wf = db.prepare("SELECT enabled FROM automation_workflows WHERE key = 'followup_due_reminder'").get() as { enabled: number } | undefined;
  if (wf && !wf.enabled) return { dueNotified: 0, overdueNotified: 0 };

  const nowIso = new Date().toISOString();
  const soonIso = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  let dueNotified = 0;
  let overdueNotified = 0;

  const dueTasks = db
    .prepare(
      "SELECT id, enquiry_ref, assigned_to_user_id, title, due_at FROM crm_tasks WHERE status = 'pending' AND reminded_at IS NULL AND due_at <= ? AND due_at >= ?",
    )
    .all(soonIso, nowIso) as { id: number; enquiry_ref: string | null; assigned_to_user_id: number | null; title: string; due_at: string }[];

  for (const t of dueTasks) {
    if (t.assigned_to_user_id) {
      createNotification({
        userId: t.assigned_to_user_id,
        eventType: 'followup_due',
        title: `Follow-up due soon: ${t.title}`,
        body: t.enquiry_ref ? `Enquiry ${t.enquiry_ref} · Due ${t.due_at.slice(0, 16).replace('T', ' ')}` : `Due ${t.due_at.slice(0, 16).replace('T', ' ')}`,
        entityType: t.enquiry_ref ? 'enquiry' : 'task',
        entityId: t.enquiry_ref || String(t.id),
      });
    }
    db.prepare('UPDATE crm_tasks SET reminded_at = ? WHERE id = ?').run(nowIso, t.id);
    dueNotified++;
  }

  const overdueTasks = db
    .prepare("SELECT id, enquiry_ref, assigned_to_user_id, title, due_at FROM crm_tasks WHERE status = 'pending' AND overdue_notified_at IS NULL AND due_at < ?")
    .all(nowIso) as { id: number; enquiry_ref: string | null; assigned_to_user_id: number | null; title: string; due_at: string }[];

  for (const t of overdueTasks) {
    if (t.assigned_to_user_id) {
      createNotification({
        userId: t.assigned_to_user_id,
        eventType: 'followup_overdue',
        title: `Overdue follow-up: ${t.title}`,
        body: t.enquiry_ref ? `Enquiry ${t.enquiry_ref} was due ${t.due_at.slice(0, 16).replace('T', ' ')}` : `Was due ${t.due_at.slice(0, 16).replace('T', ' ')}`,
        entityType: t.enquiry_ref ? 'enquiry' : 'task',
        entityId: t.enquiry_ref || String(t.id),
      });
    } else {
      notifyActiveAdmins({
        eventType: 'followup_overdue',
        title: `Unassigned overdue task: ${t.title}`,
        entityType: 'task',
        entityId: String(t.id),
      });
    }
    db.prepare('UPDATE crm_tasks SET overdue_notified_at = ? WHERE id = ?').run(nowIso, t.id);
    overdueNotified++;
  }

  if (dueNotified > 0 || overdueNotified > 0) {
    db.prepare("UPDATE automation_workflows SET last_run_at = ? WHERE key = 'followup_due_reminder'").run(nowIso);
  }
  return { dueNotified, overdueNotified };
}

export async function runDueJobs(limit = 10): Promise<{ processed: number; completed: number; failed: number; tasks: { dueNotified: number; overdueNotified: number } }> {
  const nowIso = new Date().toISOString();
  // Restart recovery: reclaim any job stuck in 'running' for > 5 min
  const staleCutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  db.prepare("UPDATE background_jobs SET status = 'pending', updated_at = ? WHERE status = 'running' AND updated_at < ?").run(nowIso, staleCutoff);

  const jobs = db
    .prepare("SELECT id, workflow_key, job_type, payload_json, attempts, max_attempts FROM background_jobs WHERE status = 'pending' AND next_run_at <= ? ORDER BY next_run_at ASC LIMIT ?")
    .all(nowIso, limit) as JobRow[];

  let completed = 0;
  let failed = 0;

  for (const job of jobs) {
    const claim = db.prepare("UPDATE background_jobs SET status = 'running', attempts = attempts + 1, updated_at = ? WHERE id = ? AND status = 'pending'").run(nowIso, job.id);
    if (claim.changes === 0) continue;

    try {
      const payload = JSON.parse(job.payload_json || '{}') as Record<string, unknown>;
      if (job.job_type === 'send_enquiry_acknowledgement') {
        const out = await dispatchEmail({
          to: String(payload.to || ''),
          templateKey: 'enquiry_acknowledgement',
          vars: {
            firstName: String(payload.firstName || ''),
            referenceNumber: String(payload.enquiryRef || ''),
            destination: String(payload.destination || ''),
            packageName: String(payload.packageName || ''),
            travelMonth: String(payload.travelMonth || ''),
            consultantName: String(payload.consultantName || ''),
          },
          purpose: 'transactional',
          customerId: payload.customerId ? Number(payload.customerId) : null,
          enquiryRef: String(payload.enquiryRef || ''),
          idempotencyKey: `job-ack:${job.id}`,
        });

        logLeadActivity({
          enquiryRef: String(payload.enquiryRef || ''),
          customerId: payload.customerId ? Number(payload.customerId) : null,
          eventType: out.ok ? 'email_sent' : out.status === 'skipped_unconfigured' ? 'email_skipped' : out.status === 'suppressed' ? 'email_suppressed' : 'email_failed',
          actorType: 'system',
          summary: out.ok
            ? `Acknowledgement email submitted via ${out.provider}.`
            : out.status === 'skipped_unconfigured'
              ? 'Acknowledgement email skipped — email provider not configured.'
              : out.errorMessage || 'Acknowledgement email failed.',
          metadata: { provider: out.provider, status: out.status, messageId: out.messageId },
        });

        // Only retry on genuine provider errors; skipped_unconfigured & suppressed are terminal honest outcomes
        if (out.status === 'failed') throw new Error(out.errorMessage || 'Provider failure');
      }

      const doneAt = new Date().toISOString();
      db.prepare("UPDATE background_jobs SET status = 'completed', last_error = '', updated_at = ? WHERE id = ?").run(doneAt, job.id);
      if (job.workflow_key) {
        db.prepare('UPDATE automation_workflows SET last_run_at = ? WHERE key = ?').run(doneAt, job.workflow_key);
      }
      completed++;
    } catch (err) {
      const nextAttempt = job.attempts + 1;
      const msg = err instanceof Error ? err.message : 'Job execution failed';
      if (nextAttempt >= job.max_attempts) {
        db.prepare("UPDATE background_jobs SET status = 'failed', last_error = ?, updated_at = ? WHERE id = ?").run(msg, new Date().toISOString(), job.id);
        notifyActiveAdmins({
          eventType: 'communication_failed',
          title: `Workflow job failed permanently: ${job.job_type}`,
          body: msg.slice(0, 180),
          entityType: 'job',
          entityId: String(job.id),
        });
      } else {
        const backoffSeconds = Math.min(6 * 3600, Math.pow(2, nextAttempt) * 30);
        const nextRunAt = new Date(Date.now() + backoffSeconds * 1000).toISOString();
        db.prepare("UPDATE background_jobs SET status = 'pending', last_error = ?, next_run_at = ?, updated_at = ? WHERE id = ?").run(msg, nextRunAt, new Date().toISOString(), job.id);
      }
      failed++;
    }
  }

  const tasks = scanDueTasks();
  return { processed: jobs.length, completed, failed, tasks };
}

let timer: NodeJS.Timeout | null = null;
export function startJobRunner(intervalMs = 60_000) {
  if (timer) return;
  timer = setInterval(() => {
    void runDueJobs(10).catch((err) => {
      console.error(JSON.stringify({ level: 'error', context: 'job_runner', message: err instanceof Error ? err.message : 'failed' }));
    });
  }, intervalMs);
  timer.unref();
}

export function stopJobRunner() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
