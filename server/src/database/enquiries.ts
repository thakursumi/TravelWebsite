import { db, createReference } from './db';
import { processNewLeadWorkflow } from '../services/crmWorkflow';
import type { EnquiryInput, ItineraryInput } from '../validation/enquiry';

const insertEnquiry = db.prepare(`INSERT INTO enquiries
  (reference_number,type,full_name,email,phone,destination,package_id,departure_city,travel_date,adults,children,budget_min,budget_max,travel_style,message,contact_preference,consent_given,source,idempotency_key,whatsapp_opt_in,last_activity_at)
  VALUES (@referenceNumber,@type,@fullName,@email,@phone,@destination,@packageId,@departureCity,@travelDate,@adults,@children,@budgetMin,@budgetMax,@travelStyle,@message,@contactPreference,@consentGiven,@source,@idempotencyKey,@whatsappOptIn,@now)`);

const insertItineraryRow = db.prepare(`INSERT INTO itinerary_requests
  (enquiry_id,destinations,date_flexibility,travel_duration,preferences,special_occasion,requirements)
  VALUES (?,?,?,?,?,?,?)`);

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && error.message.includes('UNIQUE constraint failed');
}

function findByIdempotencyKey(key: string | undefined): { referenceNumber: string } | null {
  if (!key) return null;
  const row = db
    .prepare('SELECT reference_number FROM enquiries WHERE idempotency_key = ? LIMIT 1')
    .get(key) as { reference_number: string } | undefined;
  return row ? { referenceNumber: row.reference_number } : null;
}

function insert(data: EnquiryInput, referenceNumber: string) {
  const result = insertEnquiry.run({
    type: data.type,
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    destination: data.destination,
    packageId: data.packageId,
    departureCity: data.departureCity,
    travelDate: data.travelDate,
    adults: data.adults,
    children: data.children,
    travelStyle: data.travelStyle,
    message: data.message,
    contactPreference: data.contactPreference,
    referenceNumber,
    budgetMin: data.budgetMin ?? null,
    budgetMax: data.budgetMax ?? null,
    consentGiven: data.consentGiven ? 1 : 0,
    source: data.source || 'website',
    idempotencyKey: data.idempotencyKey || null,
    whatsappOptIn: data.contactPreference === 'WhatsApp' ? 1 : 0,
    now: new Date().toISOString(),
  });
  return result.lastInsertRowid;
}

function safeTriggerWorkflow(data: EnquiryInput, referenceNumber: string) {
  try {
    processNewLeadWorkflow({
      enquiryRef: referenceNumber,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      destination: data.destination,
      packageId: data.packageId,
      travelDate: data.travelDate,
      travelStyle: data.travelStyle,
      source: data.source || (data.type === 'itinerary' ? 'planner' : data.type === 'package' ? 'package_page' : data.type === 'callback' ? 'quick_enquiry' : 'contact_page'),
      contactPreference: data.contactPreference,
    });
  } catch (error) {
    // Never fail enquiry persistence because of downstream workflow or communication errors
    console.error(JSON.stringify({ level: 'error', context: 'new_lead_workflow', referenceNumber, message: error instanceof Error ? error.message : 'failed' }));
  }
}

export function saveEnquiry(data: EnquiryInput): { referenceNumber: string; deduplicated?: boolean } {
  const dup = findByIdempotencyKey(data.idempotencyKey);
  if (dup) return { ...dup, deduplicated: true };

  for (let attempt = 0; attempt < 3; attempt++) {
    const referenceNumber = createReference();
    try {
      insert(data, referenceNumber);
      safeTriggerWorkflow(data, referenceNumber);
      return { referenceNumber };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const retryDup = findByIdempotencyKey(data.idempotencyKey);
        if (retryDup) return { ...retryDup, deduplicated: true };
        if (attempt < 2) continue;
      }
      throw error;
    }
  }
  throw new Error('Could not allocate unique reference number');
}

const saveItineraryTx = db.transaction((data: ItineraryInput, referenceNumber: string) => {
  const enquiryId = insert(data.enquiry, referenceNumber);
  insertItineraryRow.run(
    enquiryId,
    JSON.stringify(data.itinerary.destinations),
    data.itinerary.dateFlexibility,
    data.itinerary.travelDuration,
    JSON.stringify(data.itinerary.preferences),
    data.itinerary.specialOccasion,
    data.itinerary.requirements,
  );
  return { referenceNumber };
});

export function saveItineraryRequest(data: ItineraryInput): { referenceNumber: string; deduplicated?: boolean } {
  const dup = findByIdempotencyKey(data.enquiry.idempotencyKey);
  if (dup) return { ...dup, deduplicated: true };

  for (let attempt = 0; attempt < 3; attempt++) {
    const referenceNumber = createReference();
    try {
      const saved = saveItineraryTx(data, referenceNumber);
      safeTriggerWorkflow({ ...data.enquiry, source: data.enquiry.source === 'website' ? 'planner' : data.enquiry.source }, referenceNumber);
      return saved;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const retryDup = findByIdempotencyKey(data.enquiry.idempotencyKey);
        if (retryDup) return { ...retryDup, deduplicated: true };
        if (attempt < 2) continue;
      }
      throw error;
    }
  }
  throw new Error('Could not allocate unique reference number');
}
