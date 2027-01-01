import { db, createReference } from './db';
import type { EnquiryInput, ItineraryInput } from '../validation/enquiry';

const insertEnquiry = db.prepare(`INSERT INTO enquiries
  (reference_number,type,full_name,email,phone,destination,package_id,departure_city,travel_date,adults,children,budget_min,budget_max,travel_style,message,contact_preference,consent_given)
  VALUES (@referenceNumber,@type,@fullName,@email,@phone,@destination,@packageId,@departureCity,@travelDate,@adults,@children,@budgetMin,@budgetMax,@travelStyle,@message,@contactPreference,@consentGiven)`);

function insert(data: EnquiryInput, referenceNumber: string) {
  const result = insertEnquiry.run({
    ...data,
    referenceNumber,
    budgetMin: data.budgetMin ?? null,
    budgetMax: data.budgetMax ?? null,
    consentGiven: data.consentGiven ? 1 : 0,
  });
  return result.lastInsertRowid;
}

export function saveEnquiry(data: EnquiryInput) {
  const referenceNumber = createReference();
  const id = insert(data, referenceNumber);
  return { referenceNumber, id };
}

export function saveItineraryRequest(data: ItineraryInput) {
  return db.transaction(() => {
    const referenceNumber = createReference();
    const enquiryId = insert(data.enquiry, referenceNumber);
    db.prepare(`INSERT INTO itinerary_requests (enquiry_id,destinations,date_flexibility,travel_duration,preferences,special_occasion,requirements)
      VALUES (?,?,?,?,?,?,?)`).run(enquiryId, JSON.stringify(data.itinerary.destinations), data.itinerary.dateFlexibility, data.itinerary.travelDuration, JSON.stringify(data.itinerary.preferences), data.itinerary.specialOccasion, data.itinerary.requirements);
    return { referenceNumber, enquiryId };
  })();
}
