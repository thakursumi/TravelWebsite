export type TravelStyle = 'Honeymoon' | 'Luxury' | 'Family' | 'Adventure' | 'Culture' | 'Wellness' | 'Wildlife' | 'Group';

export interface Destination {
  id: string; slug: string; name: string; country: string; region: string; domestic: boolean;
  image: string; tagline: string; intro: string; bestTime: string; duration: string;
  experiences: string[]; tip: string; styles: TravelStyle[]; coordinates: string;
}

export interface DestinationPracticalInfo {
  currency: string;
  languages: string;
  climateOverview: string;
  transport: string;
  etiquette: string;
  entryGuidance: string;
  accessibilityNote: string;
  gallery: { src: string; alt: string }[];
  faqs: { question: string; answer: string }[];
  reviewedAt: string;
}

export interface DayPlan { day: number; title: string; description: string; }

export interface TravelPackage {
  id: string; slug: string; title: string; destinationId: string; country: string; region: string;
  type: 'Domestic' | 'International'; durationDays: number; durationNights: number;
  priceFromINR: number; currency: 'INR'; category: TravelStyle; travelStyles: TravelStyle[];
  heroImage: string; gallery: string[]; highlights: string[]; inclusions: string[]; exclusions: string[];
  dayWiseItinerary: DayPlan[]; hotelCategory: string; transferIncluded: boolean; mealsIncluded: string;
  flightIncluded: boolean; visaInformation: string; faq: { question: string; answer: string }[];
  featured: boolean; samplePricing: true; summary: string;
}

export interface JournalArticle {
  slug: string; title: string; category: string; image: string; readingTime: number;
  excerpt: string; body: { heading?: string; paragraphs: string[] }[]; tips: string[];
}
