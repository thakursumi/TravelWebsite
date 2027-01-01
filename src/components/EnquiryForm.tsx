import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { submitEnquiry } from '../lib/api';
import type { EnquiryPayload } from '../lib/api';
import { getCurrentMonthISO, isValidFutureMonth, isValidPhone } from '../lib/filters';

const enquiryFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your name (at least 2 characters).').max(100, 'Name must be 100 characters or fewer.'),
  email: z.string().trim().email('Please enter a valid email address.').max(254, 'Email address is too long.'),
  phone: z
    .string()
    .trim()
    .refine(isValidPhone, 'Please enter a valid international phone number (7–15 digits).'),
  travelDate: z
    .string()
    .trim()
    .optional()
    .refine((value) => !value || isValidFutureMonth(value), 'Please choose the current month or a future travel month.'),
  departureCity: z.string().trim().max(100, 'Departure city must be 100 characters or fewer.').optional(),
  adults: z.coerce.number().int().min(1, 'At least 1 adult is required.').max(20),
  children: z.coerce.number().int().min(0).max(20),
  message: z.string().trim().max(3000, 'Message must be 3,000 characters or fewer.').optional(),
  contactPreference: z.enum(['Email', 'Phone', 'WhatsApp']),
  consentGiven: z.boolean().refine(Boolean, 'Please agree to the privacy note.'),
  website: z.string().max(0).optional(),
});

type FormValues = z.infer<typeof enquiryFormSchema>;

export function EnquiryForm({
  type = 'contact',
  destination = '',
  packageId = '',
  packageTitle = '',
  title = 'Tell us a little about your trip',
  compact = false,
  mode = 'full',
}: {
  type?: 'package' | 'contact' | 'callback';
  destination?: string;
  packageId?: string;
  packageTitle?: string;
  title?: string;
  compact?: boolean;
  mode?: 'full' | 'quick';
}) {
  const isQuick = mode === 'quick';
  const uid = useId();
  const minMonth = getCurrentMonthISO();
  const submittingRef = useRef(false);
  const [confirmation, setConfirmation] = useState('');
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      travelDate: '',
      departureCity: '',
      adults: 2,
      children: 0,
      message: '',
      contactPreference: 'Email',
      consentGiven: false,
      website: '',
    },
  });

  async function send(values: FormValues) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setApiError('');
    try {
      const payload: EnquiryPayload = {
        ...values,
        type,
        destination: destination.trim(),
        packageId: packageId.trim(),
        travelDate: values.travelDate || '',
        departureCity: values.departureCity || '',
        message: values.message || '',
        travelStyle: '',
        consentGiven: values.consentGiven,
      };
      const result = await submitEnquiry(payload);
      setConfirmation(result.referenceNumber);
      reset();
    } catch (e) {
      setApiError(e instanceof Error ? e.message : 'We could not send your request. Please try again.');
    } finally {
      submittingRef.current = false;
    }
  }

  if (confirmation) {
    return (
      <div className={`form-confirmation ${compact ? 'compact' : ''}`} role="status" aria-live="polite">
        <span className="success-icon" aria-hidden="true"><Check size={18} /></span>
        <span className="eyebrow">REQUEST RECEIVED</span>
        <h3>Thank you, {title.includes('trip') ? 'we have your details' : 'we have your note'}.</h3>
        <p>
          Your enquiry has been saved. Your reference is <strong>{confirmation}</strong>. This is a demonstration
          request; no booking has been made.
        </p>
        <button type="button" className="text-link" onClick={() => setConfirmation('')}>
          Send another enquiry <ArrowRight size={15} />
        </button>
      </div>
    );
  }

  const nameId = `${uid}-name`;
  const phoneId = `${uid}-phone`;
  const emailId = `${uid}-email`;
  const dateId = `${uid}-date`;
  const cityId = `${uid}-city`;
  const adultsId = `${uid}-adults`;
  const childrenId = `${uid}-children`;
  const contactId = `${uid}-contact`;
  const messageId = `${uid}-message`;
  const websiteId = `${uid}-website`;

  return (
    <form className={`enquiry-form ${compact ? 'compact' : ''}`} onSubmit={handleSubmit(send)} noValidate>
      {!compact && <h3>{title}</h3>}
      {destination && (
        <p className="form-context">
          Planning {packageTitle ? <><strong>{packageTitle}</strong> in </> : 'a journey to '}
          <strong>{destination}</strong>
        </p>
      )}
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor={nameId}>Your name</label>
          <input
            id={nameId}
            autoComplete="name"
            maxLength={100}
            placeholder="Full name"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? `${nameId}-err` : undefined}
            {...register('fullName')}
          />
          {errors.fullName && <small id={`${nameId}-err`} className="field-error" role="alert">{errors.fullName.message}</small>}
        </div>
        <div className="form-field">
          <label htmlFor={phoneId}>Phone number</label>
          <input
            id={phoneId}
            type="tel"
            autoComplete="tel"
            maxLength={24}
            placeholder="+91 98765 43210"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? `${phoneId}-err` : undefined}
            {...register('phone')}
          />
          {errors.phone && <small id={`${phoneId}-err`} className="field-error" role="alert">{errors.phone.message}</small>}
        </div>
        <div className="form-field full">
          <label htmlFor={emailId}>Email address</label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            maxLength={254}
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${emailId}-err` : undefined}
            {...register('email')}
          />
          {errors.email && <small id={`${emailId}-err`} className="field-error" role="alert">{errors.email.message}</small>}
        </div>
        <div className="form-field">
          <label htmlFor={dateId}>Preferred travel month</label>
          <input
            id={dateId}
            type="month"
            min={minMonth}
            aria-invalid={Boolean(errors.travelDate)}
            aria-describedby={errors.travelDate ? `${dateId}-err` : undefined}
            {...register('travelDate')}
          />
          {errors.travelDate && <small id={`${dateId}-err`} className="field-error" role="alert">{errors.travelDate.message}</small>}
        </div>
        {!isQuick && (
          <>
            <div className="form-field">
              <label htmlFor={cityId}>Departure city</label>
              <input
                id={cityId}
                maxLength={100}
                placeholder="e.g. Mumbai"
                aria-invalid={Boolean(errors.departureCity)}
                {...register('departureCity')}
              />
              {errors.departureCity && <small className="field-error" role="alert">{errors.departureCity.message}</small>}
            </div>
            <div className="form-field">
              <label htmlFor={adultsId}>Adults</label>
              <select id={adultsId} {...register('adults', { valueAsNumber: true })}>
                {Array.from({ length: 10 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} {i === 0 ? 'adult' : 'adults'}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor={childrenId}>Children</label>
              <select id={childrenId} {...register('children', { valueAsNumber: true })}>
                {Array.from({ length: 7 }, (_, i) => (
                  <option key={i} value={i}>
                    {i === 0 ? 'No children' : `${i} ${i === 1 ? 'child' : 'children'}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor={contactId}>Preferred contact</label>
              <select id={contactId} {...register('contactPreference')}>
                <option value="Email">Email</option>
                <option value="Phone">Phone</option>
                <option value="WhatsApp">WhatsApp</option>
              </select>
            </div>
          </>
        )}
        <div className="form-field full">
          <label htmlFor={messageId}>Anything we should know?</label>
          <textarea
            id={messageId}
            rows={compact ? 3 : 4}
            maxLength={3000}
            placeholder="Your interests, room preferences, or a question..."
            aria-invalid={Boolean(errors.message)}
            {...register('message')}
          />
          {errors.message && <small className="field-error" role="alert">{errors.message.message}</small>}
        </div>
      </div>
      <div className="honeypot" aria-hidden="true">
        <label htmlFor={websiteId}>Leave this field empty</label>
        <input id={websiteId} tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
      <label className="consent-check">
        <input type="checkbox" aria-invalid={Boolean(errors.consentGiven)} {...register('consentGiven')} />
        <span>
          I agree to Aurelia Journeys using these details to respond to my enquiry per the{' '}
          <Link to="/privacy" className="inline-doc-link">privacy note</Link>. This is a demonstration form.
        </span>
      </label>
      {errors.consentGiven && <small className="field-error consent-error" role="alert">{errors.consentGiven.message}</small>}
      {apiError && <p className="api-error" role="alert">{apiError}</p>}
      <button type="submit" className="button button-dark form-submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <LoaderCircle className="spin" size={16} aria-hidden="true" /> Sending securely
          </>
        ) : (
          <>
            Send enquiry <ArrowRight size={16} />
          </>
        )}
      </button>
      <p className="form-note">Sample itinerary and indicative pricing. Final quotation subject to availability.</p>
    </form>
  );
}
