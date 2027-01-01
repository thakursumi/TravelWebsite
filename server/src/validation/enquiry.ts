import { z } from 'zod';
import { isValidFutureMonth, isValidPhone } from '../../../src/lib/filters';

const cleanText = (max: number) => z.string().trim().max(max).optional().default('');
const budgetRange = <T extends { budgetMin?: number; budgetMax?: number }>(data: T) =>
  !data.budgetMin || !data.budgetMax || data.budgetMin <= data.budgetMax;
const budgetMessage = {
  path: ['budgetMax'],
  message: 'Maximum budget must be greater than minimum budget.',
};

const travelDateSchema = z
  .string()
  .trim()
  .max(60)
  .optional()
  .default('')
  .refine(
    (value) => value === '' || isValidFutureMonth(value),
    'Please choose the current month or a future travel month.',
  );

export const enquiryObjectSchema = z.object({
  type: z.enum(['package', 'contact', 'callback', 'itinerary']).default('contact'),
  fullName: z.string().trim().min(2, 'Please enter your name.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(24, 'Phone number is too long.')
    .refine(isValidPhone, 'Please enter a valid international phone number (7–15 digits).'),
  destination: cleanText(240),
  packageId: cleanText(120),
  departureCity: cleanText(100),
  travelDate: travelDateSchema,
  adults: z.coerce.number().int().min(1).max(20).default(2),
  children: z.coerce.number().int().min(0).max(20).default(0),
  budgetMin: z.coerce.number().int().min(0).max(100000000).optional(),
  budgetMax: z.coerce.number().int().min(0).max(100000000).optional(),
  travelStyle: cleanText(160),
  message: cleanText(3000),
  contactPreference: z.enum(['Email', 'Phone', 'WhatsApp']).optional().default('Email'),
  source: z
    .enum(['homepage', 'destination_page', 'package_page', 'planner', 'contact_page', 'quick_enquiry', 'manual', 'website'])
    .optional()
    .default('website'),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  consentGiven: z.coerce.boolean().refine(Boolean, 'Consent is required.'),
  // Accepted silently by Zod so the route handler rejects bots without leaking field rules
  website: z.string().max(500).optional().default(''),
});

export const enquirySchema = enquiryObjectSchema.refine(budgetRange, budgetMessage);

export const itinerarySchema = z.object({
  enquiry: enquiryObjectSchema.extend({ type: z.literal('itinerary') }).refine(budgetRange, budgetMessage),
  itinerary: z.object({
    destinations: z.array(z.string().trim().min(1).max(100)).min(1, 'Choose at least one destination.').max(30),
    dateFlexibility: z.string().trim().max(100).default(''),
    travelDuration: z.string().trim().max(80).default(''),
    preferences: z.array(z.string().trim().max(60)).max(15).default([]),
    specialOccasion: z.string().trim().max(100).default(''),
    requirements: z.string().trim().max(3000).default(''),
  }),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
export type ItineraryInput = z.infer<typeof itinerarySchema>;
