import { useCallback, useEffect, useState } from 'react';
import { Play, RefreshCw, XCircle } from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import { useToast } from '../../components/ui';

export function AutomationView() {
  const toast = useToast();
  const [tab, setTab] = useState<'workflows' | 'routing' | 'jobs' | 'templates' | 'integrations'>('workflows');
  const [workflows, setWorkflows] = useState<{ key: string; name: string; trigger_event: string; enabled: number; delay_minutes: number; max_retries: number; last_run_at: string | null }[]>([]);
  const [rules, setRules] = useState<{ id: number; name: string; mode: string; enabled: number }[]>([]);
  const [jobs, setJobs] = useState<{ id: number; workflow_key: string; job_type: string; status: string; attempts: number; max_attempts: number; last_error: string; next_run_at: string }[]>([]);
  const [templates, setTemplates] = useState<{ key: string; label: string; purpose: string; activeTrigger: boolean; note: string }[]>([]);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [integrations, setIntegrations] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const [wf, r, j, tpl, intg] = await Promise.all([
        adminFetch<{ items: typeof workflows }>('admin/automations'),
        adminFetch<{ items: typeof rules }>('admin/assignment-rules'),
        adminFetch<{ items: typeof jobs }>('admin/jobs'),
        adminFetch<{ items: typeof templates }>('admin/email-templates'),
        adminFetch<Record<string, unknown>>('admin/integrations'),
      ]);
      setWorkflows(wf.items);
      setRules(r.items);
      setJobs(j.items);
      setTemplates(tpl.items);
      setIntegrations(intg);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load automation data.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleWf(key: string, enabled: boolean) {
    try {
      await adminFetch(`admin/automations/${key}`, { method: 'PATCH', body: JSON.stringify({ enabled }) });
      toast.notify(`${key} ${enabled ? 'enabled' : 'disabled'}`, 'success');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Workflow change blocked.');
    }
  }

  async function updateRule(id: number, mode: string) {
    await adminFetch(`admin/assignment-rules/${id}`, { method: 'PATCH', body: JSON.stringify({ mode }) });
    toast.notify(`Lead routing updated to ${mode}`, 'success');
    load();
  }

  async function runJobsNow() {
    const res = await adminFetch<{ processed: number; completed: number; failed: number }>('admin/jobs/run', { method: 'POST' });
    toast.notify(`Processed ${res.processed} job(s): ${res.completed} completed, ${res.failed} failed`, 'info');
    load();
  }

  async function jobAction(id: number, act: 'retry' | 'cancel') {
    await adminFetch(`admin/jobs/${id}/${act}`, { method: 'POST' });
    toast.notify(`Job ${act} queued`, 'info');
    load();
  }

  async function previewTemplate(templateKey: string) {
    const res = await adminFetch<{ subject: string; html: string }>('admin/email-templates/preview', {
      method: 'POST',
      body: JSON.stringify({ templateKey }),
    });
    setPreview(res);
  }

  const emailInfo = (integrations?.email || {}) as Record<string, unknown>;
  const waInfo = (integrations?.whatsapp || {}) as Record<string, unknown>;
  const rzpInfo = (integrations?.razorpay || {}) as Record<string, unknown>;
  const jobInfo = (integrations?.jobProcessor || {}) as Record<string, unknown>;

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>Automation &amp; Integrations</h2>
        <div className="adm-table-actions">
          <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={runJobsNow}><Play size={12} /> Run due jobs</button>
        </div>
      </div>

      <div className="adm-toolbar">
        {(['workflows', 'routing', 'jobs', 'templates', 'integrations'] as const).map((t) => (
          <button key={t} type="button" className={`adm-btn adm-btn-sm ${tab === t ? '' : 'is-ghost'}`} style={{ textTransform: 'capitalize' }} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}

      {tab === 'workflows' && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Workflow</th><th>Trigger</th><th>Delay</th><th>Last run</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {workflows.map((w) => (
                <tr key={w.key}>
                  <td><strong>{w.name}</strong><br /><small style={{ color: '#64716f' }}>{w.key}</small></td>
                  <td><code>{w.trigger_event}</code></td>
                  <td>{w.delay_minutes} min</td>
                  <td>{w.last_run_at ? w.last_run_at.slice(0, 19).replace('T', ' ') : 'Never'}</td>
                  <td><span className={`adm-status ${w.enabled ? 'is-active' : 'is-archived'}`}>{w.enabled ? 'Active' : 'Disabled'}</span></td>
                  <td>
                    <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => toggleWf(w.key, !w.enabled)}>
                      {w.enabled ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'routing' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {rules.map((r) => (
            <div key={r.id} className="adm-subpanel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div><strong>{r.name}</strong><br /><small style={{ color: '#64716f' }}>Disabled staff never receive automated assignments.</small></div>
              <select className="adm-select" value={r.mode} onChange={(e) => updateRule(r.id, e.target.value)} aria-label="Assignment mode">
                <option value="manual">Manual assignment</option>
                <option value="round_robin">Round-robin (active staff)</option>
                <option value="destination">Destination specialization</option>
                <option value="style">Travel style specialization</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {tab === 'jobs' && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>ID</th><th>Type</th><th>Attempts</th><th>Status</th><th>Last error</th><th>Action</th></tr></thead>
            <tbody>
              {jobs.length ? jobs.map((j) => (
                <tr key={j.id}>
                  <td>#{j.id}</td>
                  <td>{j.job_type}<br /><small style={{ color: '#64716f' }}>{j.workflow_key}</small></td>
                  <td>{j.attempts}/{j.max_attempts}</td>
                  <td><span className={`adm-status is-${j.status}`}>{j.status}</span></td>
                  <td><small>{j.last_error || '—'}</small></td>
                  <td>
                    <div className="adm-table-actions">
                      {(j.status === 'failed' || j.status === 'cancelled') && (
                        <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => jobAction(j.id, 'retry')}><RefreshCw size={12} /> Retry</button>
                      )}
                      {j.status === 'pending' && (
                        <button type="button" className="adm-btn is-danger adm-btn-sm" onClick={() => jobAction(j.id, 'cancel')}><XCircle size={12} /> Cancel</button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : <tr><td colSpan={6} className="adm-empty">No queued background jobs yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'templates' && (
        <div className="adm-grid-2">
          <div style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
            {templates.map((t) => (
              <div key={t.key} className="adm-subpanel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <strong>{t.label}</strong>
                  <div style={{ fontSize: 11, color: '#64716f' }}>{t.purpose} · {t.activeTrigger ? 'Active' : 'Event-gated preview'}</div>
                </div>
                <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => previewTemplate(t.key)}>Preview</button>
              </div>
            ))}
          </div>
          <div className="adm-subpanel" style={{ alignContent: 'start' }}>
            <h3>Safe Template Preview (no email sent)</h3>
            {preview ? (
              <>
                <div style={{ fontSize: 12, marginBottom: 8 }}><strong>Subject:</strong> {preview.subject}</div>
                <iframe title="Email template preview" sandbox="" srcDoc={preview.html} style={{ width: '100%', height: 380, border: '1px solid #ddd5c8', background: '#fff' }} />
              </>
            ) : <small style={{ color: '#64716f' }}>Select a template to inspect escaped HTML output.</small>}
          </div>
        </div>
      )}

      {tab === 'integrations' && (
        <div className="adm-grid-2">
          <div className="adm-subpanel">
            <h3>Email Provider ({String(emailInfo.provider || 'none')})</h3>
            <span className={`adm-status ${emailInfo.status === 'connected' ? 'is-active' : 'is-draft'}`}>{String(emailInfo.status || 'not_configured').replaceAll('_', ' ')}</span>
            <p style={{ fontSize: 12, color: '#505b59', margin: '8px 0 0' }}>
              Sender domain: {String(emailInfo.senderDomain || 'Not set')}<br />
              Webhook secret set: {emailInfo.webhookConfigured ? 'Yes' : 'No'}<br />
              Mode: {emailInfo.dryRun ? 'Authorized dry-run test mode' : 'Live env config'}
            </p>
          </div>
          <div className="adm-subpanel">
            <h3>WhatsApp Cloud API (Official Meta)</h3>
            <span className={`adm-status ${waInfo.status === 'connected' ? 'is-active' : 'is-draft'}`}>{String(waInfo.status || 'not_configured').replaceAll('_', ' ')}</span>
            <p style={{ fontSize: 12, color: '#505b59', margin: '8px 0 0' }}>
              Graph API: {String(waInfo.apiVersion || 'v21.0')} · Webhook set: {waInfo.webhookConfigured ? 'Yes' : 'No'}<br />
              {String(waInfo.note || '')}
            </p>
          </div>
          <div className="adm-subpanel">
            <h3>Razorpay Payments</h3>
            <span className={`adm-status ${rzpInfo.status === 'connected' ? 'is-active' : 'is-draft'}`}>{String(rzpInfo.status || 'not_configured').replaceAll('_', ' ')}</span>
            <p style={{ fontSize: 12, color: '#505b59', margin: '8px 0 0' }}>
              Mode: {String(rzpInfo.mode || 'unconfigured')} · Webhook set: {rzpInfo.webhookConfigured ? 'Yes' : 'No'}<br />
              {String(rzpInfo.note || '')}
            </p>
          </div>
          <div className="adm-subpanel">
            <h3>Background Job Processor</h3>
            <span className={`adm-status ${jobInfo.status === 'connected' ? 'is-active' : 'is-draft'}`}>{String(jobInfo.status || 'connected')}</span>
            <p style={{ fontSize: 12, color: '#505b59', margin: '8px 0 0' }}>
              Mode: SQLite persistent queue · Timezone: {String(jobInfo.timezone || 'Asia/Kolkata')}<br />
              Pending: {String(jobInfo.pendingJobs ?? 0)} · Failed: {String(jobInfo.failedJobs ?? 0)}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

// ---- REAL CRM ANALYTICS ----
interface AnalyticsData {
  summary: {
    totalLeads: number; assignedLeads: number; unassignedLeads: number; convertedLeads: number;
    conversionRatePct: number | null; avgFirstResponseMinutes: number | null; pendingTasks: number; overdueTasks: number;
  };
  breakdowns: {
    byStatus: { label: string; count: number }[];
    bySource: { label: string; count: number }[];
    byDestination: { label: string; count: number }[];
    consultantWorkload: { label: string; count: number }[];
    messages: { channel: string; status: string; count: number }[];
  };
}

function BarList({ rows, gold = false }: { rows: { label: string; count: number }[]; gold?: boolean }) {
  if (!rows.length) return <p className="adm-empty">No records yet.</p>;
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="adm-bars">
      {rows.map((r) => (
        <div className="adm-bar-row" key={r.label}>
          <span style={{ textTransform: 'capitalize', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label.replaceAll('_', ' ')}</span>
          <div className="adm-bar-track"><div className={`adm-bar-fill ${gold ? 'is-gold' : ''}`} style={{ width: `${(r.count / max) * 100}%` }} /></div>
          <strong>{r.count}</strong>
        </div>
      ))}
    </div>
  );
}

export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [source, setSource] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (source) qs.set('source', source);
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      setData(await adminFetch<AnalyticsData>(`admin/analytics?${qs.toString()}`));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load analytics.');
    }
  }, [source, from, to]);

  useEffect(() => { load(); }, [load]);

  if (error) return <div className="adm-error">{error}</div>;
  if (!data) return <div className="adm-empty">Calculating real CRM analytics…</div>;
  const { summary, breakdowns } = data;

  return (
    <>
      <div className="adm-panel" style={{ marginBottom: 18 }}>
        <div className="adm-toolbar" style={{ marginBottom: 0 }}>
          <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filter analytics by source">
            <option value="">All lead sources</option>
            <option value="package_page">Package page</option><option value="destination_page">Destination page</option>
            <option value="planner">Trip planner</option><option value="contact_page">Contact page</option>
            <option value="quick_enquiry">Quick enquiry</option><option value="manual">Manual</option>
          </select>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </div>
      </div>

      <div className="adm-kpi-grid">
        <div className="adm-kpi"><small>Total leads</small><strong>{summary.totalLeads}</strong><span>{summary.assignedLeads} assigned · {summary.unassignedLeads} unassigned</span></div>
        <div className="adm-kpi"><small>Conversion rate</small><strong>{summary.conversionRatePct !== null ? `${summary.conversionRatePct}%` : '—'}</strong><span>{summary.convertedLeads} converted</span></div>
        <div className="adm-kpi"><small>Avg first response</small><strong>{summary.avgFirstResponseMinutes !== null ? `${summary.avgFirstResponseMinutes}m` : '—'}</strong><span>From submission to first stage move</span></div>
        <div className="adm-kpi"><small>Pending tasks</small><strong>{summary.pendingTasks}</strong><span>{summary.overdueTasks} overdue</span></div>
        <div className="adm-kpi"><small>Email events</small><strong>{breakdowns.messages.filter((m) => m.channel === 'email').reduce((s, x) => s + x.count, 0)}</strong><span>By delivery outcome below</span></div>
        <div className="adm-kpi"><small>WhatsApp events</small><strong>{breakdowns.messages.filter((m) => m.channel === 'whatsapp').reduce((s, x) => s + x.count, 0)}</strong><span>Official Cloud API only</span></div>
      </div>

      <div className="adm-grid-2">
        <section className="adm-panel"><div className="adm-panel-head"><h2>Leads by status</h2></div><BarList rows={breakdowns.byStatus} /></section>
        <section className="adm-panel"><div className="adm-panel-head"><h2>Leads by source</h2></div><BarList rows={breakdowns.bySource} gold /></section>
        <section className="adm-panel"><div className="adm-panel-head"><h2>Leads by destination</h2></div><BarList rows={breakdowns.byDestination} /></section>
        <section className="adm-panel"><div className="adm-panel-head"><h2>Consultant active workload</h2></div><BarList rows={breakdowns.consultantWorkload} gold /></section>
      </div>
      <section className="adm-panel">
        <div className="adm-panel-head"><h2>Message delivery outcomes</h2></div>
        <BarList rows={breakdowns.messages.map((m) => ({ label: `${m.channel} · ${m.status}`, count: m.count }))} />
      </section>
    </>
  );
}
