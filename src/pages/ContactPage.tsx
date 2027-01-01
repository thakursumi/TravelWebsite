import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Compass, MessageSquare, ShieldCheck, Sparkles } from 'lucide-react';
import { EnquiryForm } from '../components/EnquiryForm';
import { Eyebrow, Image, useSEO } from '../components/Shared';
import { Breadcrumb } from '../components/ui';

const CONTACT_FAQS = [
  {
    q: 'What happens after I submit an enquiry?',
    a: 'When connected to the Express API server, your request is validated and stored in SQLite with a unique reference number (AJ-*). On static previews without an API base, the form reports honestly that no server is connected.',
  },
  {
    q: 'Should I use Quick Enquiry or the full Trip Planner?',
    a: 'Use Quick Enquiry for a brief question or single destination note. Use the 8-step Trip Planner when you want to outline preferred dates, group composition, mood, pace and indicative budget.',
  },
  {
    q: 'Are there published phone numbers or office addresses?',
    a: 'No. Aurelia Journeys is a demonstration platform, so no unverified phone line, WhatsApp number or physical office address is displayed.',
  },
];

export default function ContactPage() {
  useSEO(
    'Contact and enquiries',
    'Start a personalized travel conversation using our quick enquiry form or 8-step trip planner.',
    {
      image: '/images/experiences/romantic-dining.jpg',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: 'Contact Aurelia Journeys',
          description: 'Travel consultation enquiry pathways and demonstration contact details.',
          url: typeof window !== 'undefined' ? `${window.location.origin}/contact` : '/contact',
        },
      ],
    },
  );

  const [formMode, setFormMode] = useState<'full' | 'quick'>('full');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="ct-page">
      <section className="ct-hero">
        <Image src="/images/experiences/romantic-dining.jpg" alt="Evening dining atmosphere inspiring personal travel conversations" loading="eager" />
        <div className="ct-hero-shade" aria-hidden="true" />
        <div className="ct-hero-inner">
          <Breadcrumb light items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]} />
          <Eyebrow>WE’D LOVE TO HEAR WHAT YOU’RE IMAGINING</Eyebrow>
          <h1>Every journey<br />starts with <em>hello.</em></h1>
          <p>Choose a brief note or shape an eight-step itinerary brief. There is no wrong place to begin.</p>
        </div>
      </section>

      <section className="ct-pathways section-pad" aria-label="Consultation options">
        <Link to="/plan-your-trip" className="ct-pathway-card">
          <Sparkles size={20} aria-hidden="true" />
          <small>FULL BRIEF</small>
          <h2>8-step trip planner</h2>
          <p>Map out destinations, flexible dates, group size, pace and indicative budget.</p>
          <span>Open planner <ArrowRight size={14} /></span>
        </Link>
        <a href="#enquiry-form" onClick={() => setFormMode('quick')} className="ct-pathway-card is-highlight">
          <MessageSquare size={20} aria-hidden="true" />
          <small>FAST NOTE</small>
          <h2>Quick enquiry</h2>
          <p>Share just your name, contact detail, approximate month and a short note.</p>
          <span>Write a quick note <ArrowRight size={14} /></span>
        </a>
        <Link to="/packages" className="ct-pathway-card">
          <Compass size={20} aria-hidden="true" />
          <small>INSPIRATION FIRST</small>
          <h2>Curated journeys</h2>
          <p>Browse sample itineraries with indicative INR estimates and compare up to three.</p>
          <span>Browse journeys <ArrowRight size={14} /></span>
        </Link>
      </section>

      <section id="enquiry-form" className="ct-main section-pad">
        <div className="ct-copy">
          <Eyebrow>A PERSONAL NOTE IS A GOOD START</Eyebrow>
          <h2>Tell us a little<br /><em>about your trip.</em></h2>
          <p>All enquiry pathways share one validated submission client—keeping your data handling consistent and honest.</p>

          <div className="ct-assurance">
            <ShieldCheck size={20} aria-hidden="true" />
            <div>
              <strong>Your details stay private.</strong>
              <span>No marketing opt-in is required. Review our <Link to="/privacy" className="inline-doc-link">privacy note</Link> for storage details.</span>
            </div>
          </div>

          <div className="ct-demo-notice">
            <strong>Verified contact information notice</strong>
            <p>Aurelia Journeys is a demonstration brand. No public phone number, WhatsApp line, office address or guaranteed response SLA is invented or published here.</p>
          </div>
        </div>

        <div className="ct-form-card">
          <div className="ct-mode-switch" role="tablist" aria-label="Enquiry form length">
            <button
              type="button"
              role="tab"
              aria-selected={formMode === 'full'}
              className={formMode === 'full' ? 'is-active' : ''}
              onClick={() => setFormMode('full')}
            >
              Full enquiry
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={formMode === 'quick'}
              className={formMode === 'quick' ? 'is-active' : ''}
              onClick={() => setFormMode('quick')}
            >
              Quick enquiry
            </button>
          </div>
          <EnquiryForm
            type="contact"
            mode={formMode}
            title={formMode === 'quick' ? 'Quick enquiry' : 'Start your enquiry'}
          />
        </div>
      </section>

      <section className="ct-faq section-pad">
        <Eyebrow>GOOD TO KNOW</Eyebrow>
        <h2>Questions about <em>enquiring.</em></h2>
        {CONTACT_FAQS.map((item, i) => (
          <div className="faq-item" key={item.q}>
            <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
              <span>{item.q}</span>
              <ChevronDown size={17} aria-hidden="true" />
            </button>
            <AnimatePresence initial={false}>
              {openFaq === i && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  {item.a}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        ))}
      </section>
    </div>
  );
}
