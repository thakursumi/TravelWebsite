export interface EnquiryPayload {
  type: 'package' | 'contact' | 'callback' | 'itinerary';
  fullName: string;
  email: string;
  phone: string;
  destination?: string;
  packageId?: string;
  departureCity?: string;
  travelDate?: string;
  adults?: number;
  children?: number;
  budgetMin?: number;
  budgetMax?: number;
  travelStyle?: string;
  message?: string;
  contactPreference?: 'Email' | 'Phone' | 'WhatsApp';
  source?: 'homepage' | 'destination_page' | 'package_page' | 'planner' | 'contact_page' | 'quick_enquiry' | 'manual' | 'website';
  idempotencyKey?: string;
  consentGiven: boolean;
  website?: string;
}

export interface SubmitResult {
  received: true;
  referenceNumber: string;
}

export interface PaginatedResponse<T> {
  total: number;
  limit: number;
  offset: number;
  items: T[];
}

const base = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 12000;

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${base}/api/${path}`, {
      credentials: 'same-origin',
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    const text = await response.text();
    let result: Record<string, unknown> = {};
    try {
      result = text ? JSON.parse(text) : {};
    } catch {
      result = {};
    }
    if (!response.ok) {
      if (response.status === 404 && !base) {
        throw new Error(
          'The Aurelia API server is not connected on this preview deployment yet. No request was saved—please run the local API server or configure VITE_API_BASE.',
        );
      }
      const message = typeof result.error === 'string' && result.error ? result.error : 'Request failed. Please try again.';
      throw new Error(message);
    }
    return result as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('The request timed out. Please check your connection and try again.');
    }
    if (error instanceof TypeError) {
      throw new Error('Unable to reach the Aurelia API service. Check your connection and try again.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function send(path: string, payload: unknown): Promise<SubmitResult> {
  const result = await apiRequest<Record<string, unknown>>(path, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!result.received || typeof result.referenceNumber !== 'string') {
    throw new Error('Unexpected response from the enquiry service. Please try again.');
  }
  return { received: true, referenceNumber: result.referenceNumber };
}

export const checkApiHealth = () =>
  apiRequest<{ status: string; service: string; database: string }>('health');

export const submitEnquiry = (payload: EnquiryPayload) => send('enquiries', payload);

export const submitItinerary = (
  enquiry: EnquiryPayload,
  itinerary: {
    destinations: string[];
    dateFlexibility: string;
    travelDuration: string;
    preferences: string[];
    specialOccasion: string;
    requirements: string;
  },
) => send('itinerary-requests', { enquiry: { ...enquiry, type: 'itinerary' }, itinerary });

export const subscribeNewsletterApi = (email: string, consentGiven: boolean) =>
  apiRequest<{ subscribed: boolean; status: string }>('newsletter', {
    method: 'POST',
    body: JSON.stringify({ email, consentGiven }),
  });

export const fetchDestinationsApi = <T = Record<string, unknown>>(query = '') =>
  apiRequest<PaginatedResponse<T>>(`destinations${query ? `?${query.replace(/^\?/, '')}` : ''}`);

export const fetchDestinationBySlugApi = <T = Record<string, unknown>>(slug: string) =>
  apiRequest<{ destination: T; packages: Record<string, unknown>[] }>(`destinations/${encodeURIComponent(slug)}`);

export const fetchPackagesApi = <T = Record<string, unknown>>(query = '') =>
  apiRequest<PaginatedResponse<T>>(`packages${query ? `?${query.replace(/^\?/, '')}` : ''}`);

export const fetchPackageBySlugApi = <T = Record<string, unknown>>(slug: string) =>
  apiRequest<{ package: T; destination: Record<string, unknown> | null; recommendations: Record<string, unknown>[] }>(
    `packages/${encodeURIComponent(slug)}`,
  );

export const fetchJournalApi = <T = Record<string, unknown>>() =>
  apiRequest<{ items: T[] }>('journal');
