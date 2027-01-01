export type EmailTemplateKey =
  | 'enquiry_acknowledgement'
  | 'admin_new_enquiry'
  | 'consultant_assignment'
  | 'staff_followup_reminder'
  | 'quotation_notification'
  | 'booking_confirmation'
  | 'payment_receipt'
  | 'travel_information'
  | 'newsletter_confirmation';

export interface TemplateMeta {
  key: EmailTemplateKey;
  label: string;
  purpose: 'transactional' | 'marketing';
  activeTrigger: boolean;
  note: string;
  sampleVars: Record<string, string>;
}

export const EMAIL_TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    key: 'enquiry_acknowledgement',
    label: 'Customer enquiry acknowledgement',
    purpose: 'transactional',
    activeTrigger: true,
    note: 'Triggered automatically by Workflow A on new enquiry intake (when email provider is configured).',
    sampleVars: {
      firstName: 'Asha',
      referenceNumber: 'AJ-270101-SAMPLE',
      destination: 'Bali',
      packageName: 'Romantic Bali Escape',
      travelMonth: 'May 2027',
      consultantName: 'Aurelia Travel Desk',
      contactEmail: 'concierge@your-domain.com',
    },
  },
  {
    key: 'admin_new_enquiry',
    label: 'New enquiry alert (Admin)',
    purpose: 'transactional',
    activeTrigger: true,
    note: 'Internal notification template for newly received leads.',
    sampleVars: {
      referenceNumber: 'AJ-270101-SAMPLE',
      customerName: 'Asha Verma',
      destination: 'Bali',
      source: 'package_page',
      travelMonth: 'May 2027',
    },
  },
  {
    key: 'consultant_assignment',
    label: 'Consultant assignment notification',
    purpose: 'transactional',
    activeTrigger: true,
    note: 'Sent when an active consultant is assigned to a lead.',
    sampleVars: {
      consultantName: 'Priya Nair',
      referenceNumber: 'AJ-270101-SAMPLE',
      customerName: 'Asha Verma',
      destination: 'Bali',
    },
  },
  {
    key: 'staff_followup_reminder',
    label: 'Follow-up reminder (Staff)',
    purpose: 'transactional',
    activeTrigger: true,
    note: 'Triggered by Workflow B for due or overdue follow-up tasks.',
    sampleVars: {
      consultantName: 'Priya Nair',
      taskTitle: 'Confirm villa preferences',
      referenceNumber: 'AJ-270101-SAMPLE',
      dueAt: '2027-01-02 10:00 IST',
    },
  },
  {
    key: 'quotation_notification',
    label: 'Personalized quotation notification',
    purpose: 'transactional',
    activeTrigger: false,
    note: 'Preview ready; automated trigger awaits Quotations module.',
    sampleVars: {
      firstName: 'Asha',
      referenceNumber: 'AJ-270101-SAMPLE',
      destination: 'Bali',
      packageName: 'Romantic Bali Escape',
    },
  },
  {
    key: 'booking_confirmation',
    label: 'Booking confirmation notification',
    purpose: 'transactional',
    activeTrigger: false,
    note: 'Preview ready; automated trigger awaits Bookings module.',
    sampleVars: {
      firstName: 'Asha',
      referenceNumber: 'AJ-270101-SAMPLE',
      destination: 'Bali',
      travelMonth: 'May 2027',
    },
  },
  {
    key: 'payment_receipt',
    label: 'Payment receipt notification',
    purpose: 'transactional',
    activeTrigger: false,
    note: 'Preview ready; automated trigger awaits Payments module.',
    sampleVars: {
      firstName: 'Asha',
      referenceNumber: 'AJ-270101-SAMPLE',
      amount: 'INR —',
    },
  },
  {
    key: 'travel_information',
    label: 'Travel information update',
    purpose: 'transactional',
    activeTrigger: true,
    note: 'Manual outbound template available from Lead Detail & Unified Inbox.',
    sampleVars: {
      firstName: 'Asha',
      referenceNumber: 'AJ-270101-SAMPLE',
      destination: 'Bali',
      notes: 'Please share your preferred departure airport and cabin class when convenient.',
    },
  },
  {
    key: 'newsletter_confirmation',
    label: 'Newsletter subscription confirmation',
    purpose: 'marketing',
    activeTrigger: false,
    note: 'Opt-in only marketing template with unsubscribe reference.',
    sampleVars: {
      unsubscribeNote: 'Use the unsubscribe link in any journal dispatch to opt out immediately.',
    },
  },
];

export function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function wrapLayout(heading: string, bodyHtml: string, footerNote: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f7f3ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#171e20;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f3ec;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #ddd5c8;">
        <tr><td style="background:#10272b;padding:24px 32px;border-bottom:2px solid #c8a477;">
          <div style="font-family:Georgia,serif;font-size:24px;color:#f7f3ec;letter-spacing:0.03em;">Aurelia Journeys</div>
          <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#f0d6b5;margin-top:4px;">Bespoke Travel Concierge</div>
        </td></tr>
        <tr><td style="padding:32px;">
          <h1 style="font-family:Georgia,serif;font-size:26px;font-weight:400;color:#10272b;margin:0 0 16px;">${escapeHtml(heading)}</h1>
          <div style="font-size:15px;line-height:1.65;color:#2c3638;">${bodyHtml}</div>
        </td></tr>
        <tr><td style="padding:20px 32px;background:#faf9f6;border-top:1px solid #ece7dd;font-size:12px;line-height:1.5;color:#64716f;">
          ${escapeHtml(footerNote)}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function renderEmailTemplate(
  key: EmailTemplateKey,
  vars: Record<string, string | undefined>,
): { subject: string; html: string; text: string } {
  const v = (k: string, fallback = '—') => escapeHtml(vars[k]?.trim() || fallback);
  const raw = (k: string, fallback = '—') => (vars[k]?.trim() || fallback).replaceAll(/[\r\n]+/g, ' ');

  switch (key) {
    case 'enquiry_acknowledgement':
      return {
        subject: `We received your enquiry · ${raw('referenceNumber')}`,
        html: wrapLayout(
          `Thank you, ${raw('firstName', 'traveller')}`,
          `<p>We have recorded your travel enquiry with Aurelia Journeys. A travel consultant will review your preferences and follow up using your chosen contact channel.</p>
           <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#f7f3ec;border:1px solid #e2dcd1;margin:20px 0;font-size:14px;">
             <tr><td style="color:#64716f;width:150px;">Reference</td><td><strong>${v('referenceNumber')}</strong></td></tr>
             <tr><td style="color:#64716f;">Destination</td><td>${v('destination', 'To be decided')}</td></tr>
             <tr><td style="color:#64716f;">Selected journey</td><td>${v('packageName', 'Bespoke itinerary')}</td></tr>
             <tr><td style="color:#64716f;">Travel month</td><td>${v('travelMonth', 'Flexible')}</td></tr>
             <tr><td style="color:#64716f;">Assigned desk</td><td>${v('consultantName', 'Aurelia Travel Desk')}</td></tr>
           </table>
           <p>If you wish to share additional details, reply with your enquiry reference <strong>${v('referenceNumber')}</strong>.</p>`,
          'This is a transactional acknowledgement for your submitted travel enquiry. Submitting an enquiry does not subscribe you to marketing newsletters.',
        ),
        text: `Thank you, ${raw('firstName', 'traveller')}. Your Aurelia Journeys enquiry (${raw('referenceNumber')}) for ${raw('destination', 'your trip')} has been received. Travel month: ${raw('travelMonth', 'Flexible')}.`,
      };
    case 'admin_new_enquiry':
      return {
        subject: `[New Lead] ${raw('referenceNumber')} · ${raw('destination', 'Unspecified')}`,
        html: wrapLayout(
          'New travel enquiry received',
          `<p>Reference <strong>${v('referenceNumber')}</strong> arrived from <strong>${v('source', 'website')}</strong>.</p>
           <p>Traveller: ${v('customerName')}<br>Destination: ${v('destination', 'Unspecified')}<br>Travel month: ${v('travelMonth', 'Flexible')}</p>
           <p>Open the Aurelia Admin Console to review requirements and manage follow-up tasks.</p>`,
          'Internal operational alert generated by Aurelia CRM.',
        ),
        text: `New lead ${raw('referenceNumber')} from ${raw('source', 'website')}: ${raw('customerName')} — ${raw('destination', 'Unspecified')}.`,
      };
    case 'consultant_assignment':
      return {
        subject: `Lead assigned: ${raw('referenceNumber')} · ${raw('destination', 'Bespoke')}`,
        html: wrapLayout(
          'A new lead has been assigned',
          `<p>Hello ${v('consultantName', 'Consultant')},</p>
           <p>Enquiry <strong>${v('referenceNumber')}</strong> (${v('customerName')}, ${v('destination', 'Unspecified')}) is now assigned to you in the CRM pipeline.</p>`,
          'Internal operational alert generated by Aurelia CRM.',
        ),
        text: `Lead ${raw('referenceNumber')} (${raw('customerName')} · ${raw('destination', 'Unspecified')}) has been assigned to you.`,
      };
    case 'staff_followup_reminder':
      return {
        subject: `Follow-up due: ${raw('taskTitle')} (${raw('referenceNumber')})`,
        html: wrapLayout(
          'Follow-up task reminder',
          `<p>Hello ${v('consultantName', 'Consultant')},</p>
           <p>Task <strong>${v('taskTitle')}</strong> for enquiry <strong>${v('referenceNumber')}</strong> is due at <strong>${v('dueAt')}</strong>.</p>`,
          'Internal task notification generated by Aurelia CRM.',
        ),
        text: `Reminder: ${raw('taskTitle')} for ${raw('referenceNumber')} due at ${raw('dueAt')}.`,
      };
    case 'quotation_notification':
      return {
        subject: `Your bespoke proposal · ${raw('referenceNumber')}`,
        html: wrapLayout(
          'Your travel proposal is ready',
          `<p>Dear ${v('firstName', 'traveller')},</p>
           <p>Your personalized proposal for <strong>${v('packageName', raw('destination', 'your journey'))}</strong> (${v('referenceNumber')}) has been prepared by your consultant.</p>`,
          'Preview template — automated delivery activates once the Quotations module is enabled.',
        ),
        text: `Your proposal for ${raw('packageName', raw('destination', 'your journey'))} (${raw('referenceNumber')}) is ready.`,
      };
    case 'booking_confirmation':
      return {
        subject: `Booking confirmation · ${raw('referenceNumber')}`,
        html: wrapLayout(
          'Booking confirmed',
          `<p>Dear ${v('firstName', 'traveller')},</p>
           <p>Your reservation reference <strong>${v('referenceNumber')}</strong> for ${v('destination')} (${v('travelMonth')}) is confirmed.</p>`,
          'Preview template — automated delivery activates once the Bookings module is enabled.',
        ),
        text: `Booking ${raw('referenceNumber')} for ${raw('destination')} is confirmed.`,
      };
    case 'payment_receipt':
      return {
        subject: `Payment receipt · ${raw('referenceNumber')}`,
        html: wrapLayout(
          'Payment received',
          `<p>Dear ${v('firstName', 'traveller')},</p>
           <p>We recorded payment (${v('amount')}) against reference <strong>${v('referenceNumber')}</strong>.</p>`,
          'Preview template — automated delivery activates once the Payments module is enabled.',
        ),
        text: `Payment (${raw('amount')}) recorded against ${raw('referenceNumber')}.`,
      };
    case 'travel_information':
      return {
        subject: `Travel update · ${raw('referenceNumber')}`,
        html: wrapLayout(
          `Update on your ${raw('destination', 'journey')}`,
          `<p>Dear ${v('firstName', 'traveller')},</p>
           <p>${v('notes', 'Please reach out with any questions regarding your itinerary preferences.')}</p>
           <p>Enquiry reference: <strong>${v('referenceNumber')}</strong></p>`,
          'Transactional update related to your active Aurelia Journeys enquiry.',
        ),
        text: `Dear ${raw('firstName', 'traveller')}, ${raw('notes')} (Ref: ${raw('referenceNumber')}).`,
      };
    case 'newsletter_confirmation':
      return {
        subject: 'You are subscribed to the Aurelia Journeys journal',
        html: wrapLayout(
          'Welcome to the journal',
          `<p>Thank you for explicitly opting into occasional seasonal dispatches and destination essays from Aurelia Journeys.</p>
           <p>${v('unsubscribeNote', 'You may unsubscribe at any time.')}</p>`,
          'You received this message because you opted into the Aurelia Journeys newsletter.',
        ),
        text: 'Thank you for opting into the Aurelia Journeys journal. You may unsubscribe at any time.',
      };
  }
}
