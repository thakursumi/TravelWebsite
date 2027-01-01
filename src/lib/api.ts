export interface EnquiryPayload {
  type: 'package' | 'contact' | 'callback' | 'itinerary';
  fullName: string; email: string; phone: string; destination?: string; packageId?: string;
  departureCity?: string; travelDate?: string; adults?: number; children?: number;
  budgetMin?: number; budgetMax?: number; travelStyle?: string; message?: string;
  contactPreference?: 'Email' | 'Phone' | 'WhatsApp'; consentGiven: boolean; website?: string;
}

export interface SubmitResult { received: true; referenceNumber: string; }
const base = import.meta.env.VITE_API_BASE || '';

async function send(path: string, payload: unknown): Promise<SubmitResult> {
  const response = await fetch(`${base}/api/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'We could not send your request. Please try again.');
  return result as SubmitResult;
}

export const submitEnquiry = (payload: EnquiryPayload) => send('enquiries', payload);
export const submitItinerary = (enquiry: EnquiryPayload, itinerary: {
  destinations: string[]; dateFlexibility: string; travelDuration: string;
  preferences: string[]; specialOccasion: string; requirements: string;
}) => send('itinerary-requests', { enquiry: { ...enquiry, type: 'itinerary' }, itinerary });
