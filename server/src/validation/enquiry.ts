import { z } from 'zod';

const cleanText = (max: number) => z.string().trim().max(max).optional().default('');
const budgetRange = <T extends { budgetMin?: number; budgetMax?: number }>(data: T) => !data.budgetMin || !data.budgetMax || data.budgetMin <= data.budgetMax;
const budgetMessage = { path: ['budgetMax'], message: 'Maximum budget must be greater than minimum budget' };
export const enquiryObjectSchema = z.object({
  type: z.enum(['package', 'contact', 'callback', 'itinerary']).default('contact'),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(24).regex(/^[+()\d\s.-]+$/),
  destination: cleanText(120), packageId: cleanText(120), departureCity: cleanText(100),
  travelDate: cleanText(60), adults: z.coerce.number().int().min(1).max(20).default(2),
  children: z.coerce.number().int().min(0).max(20).default(0),
  budgetMin: z.coerce.number().int().min(0).max(100000000).optional(),
  budgetMax: z.coerce.number().int().min(0).max(100000000).optional(),
  travelStyle: cleanText(80), message: cleanText(3000),
  contactPreference: z.enum(['Email', 'Phone', 'WhatsApp']).optional().default('Email'),
  consentGiven: z.coerce.boolean().refine(Boolean, 'Consent is required'),
  website: z.string().max(0).optional().default(''),
});
export const enquirySchema = enquiryObjectSchema.refine(budgetRange, budgetMessage);

export const itinerarySchema = z.object({
  enquiry: enquiryObjectSchema.extend({ type: z.literal('itinerary') }).refine(budgetRange, budgetMessage),
  itinerary: z.object({
    destinations: z.array(z.string().trim().min(1).max(100)).min(1).max(16),
    dateFlexibility: z.string().trim().max(100).default(''),
    travelDuration: z.string().trim().max(80).default(''),
    preferences: z.array(z.string().trim().max(60)).max(12).default([]),
    specialOccasion: z.string().trim().max(100).default(''),
    requirements: z.string().trim().max(3000).default(''),
  }),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
export type ItineraryInput = z.infer<typeof itinerarySchema>;
