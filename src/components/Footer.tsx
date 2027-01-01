import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { destinations, travelStyles, verifiedSocialLinks } from '../data/travel';
import { subscribeNewsletterApi } from '../lib/api';
import { EMAIL_REGEX } from '../lib/filters';
import { Brand } from './Shared';
import { useToast } from './ui';

const footerDestSlugs = ['italy', 'bali', 'japan', 'switzerland', 'santorini', 'maldives', 'kashmir', 'kerala'];
const footerDestinations = footerDestSlugs
  .map((slug) => destinations.find((d) => d.slug === slug))
  .filter((d): d is (typeof destinations)[number] => Boolean(d));

export function Footer() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();

  async function subscribe(event: FormEvent) {
    event.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || cleaned.length > 254 || !EMAIL_REGEX.test(cleaned)) {
      setError('Enter a valid email address.');
      setStatusMsg('');
      return;
    }
    if (!consent) {
      setError('Tick the consent box to subscribe.');
      setStatusMsg('');
      return;
    }
    setSubmitting(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await subscribeNewsletterApi(cleaned, true);
      const msg =
        res.status === 'already_subscribed'
          ? 'This email is already subscribed (email delivery pending launch).'
          : 'Subscription preference saved (email delivery pending launch).';
      setStatusMsg(msg);
      setEmail('');
      setConsent(false);
      toast.notify('Subscription saved', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save subscription right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="site-footer">
      <div className="footer-newsletter-band">
        <div>
          <span className="eyebrow">NOTES FROM ELSEWHERE</span>
          <h3>A little inspiration, now and then.</h3>
          <p className="footer-nl-note">
            Stores subscription preference via the Aurelia API when connected; live email dispatch is pending launch.
          </p>
        </div>
        <form onSubmit={subscribe} noValidate className="footer-nl-form">
          <label htmlFor="footer-email" className="sr-only">Your email address</label>
          <div className="footer-nl-row">
            <input
              id="footer-email"
              type="email"
              maxLength={254}
              placeholder="Your email address"
              value={email}
              aria-invalid={Boolean(error)}
              onChange={(e) => {
                setEmail(e.target.value);
                setStatusMsg('');
                setError('');
              }}
            />
            <button type="submit" className="button button-gold" disabled={submitting} aria-label="Subscribe to newsletter">
              {submitting ? 'Saving…' : 'Subscribe'} <ArrowRight size={15} />
            </button>
          </div>
          <label className="footer-nl-consent">
            <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setError(''); }} />
            <span>I consent to storing my email for future Aurelia Journeys updates.</span>
          </label>
          {(error || statusMsg) && (
            <p role="status" className="newsletter-note">
              {error || statusMsg}
            </p>
          )}
        </form>
      </div>

      <div className="footer-main footer-grid-five">
        <div className="footer-brand">
          <Brand light />
          <p>Thoughtfully crafted journeys to remarkable places. Beyond destinations. Into extraordinary.</p>
          {verifiedSocialLinks.length > 0 ? (
            <div className="social-links">
              {verifiedSocialLinks.map((social) => (
                <a key={social.href} href={social.href} aria-label={social.label} target="_blank" rel="noreferrer">
                  <span aria-hidden="true">{social.short}</span>
                </a>
              ))}
            </div>
          ) : (
            <p className="footer-social-note">Verified social channels will be added at commercial launch.</p>
          )}
        </div>

        <div className="footer-column">
          <span className="eyebrow">EXPLORE</span>
          <Link to="/destinations">All destinations</Link>
          <Link to="/packages">Signature journeys</Link>
          <Link to="/experiences">Travel experiences</Link>
          <Link to="/journal">Travel journal</Link>
        </div>

        <div className="footer-column">
          <span className="eyebrow">DESTINATIONS</span>
          {footerDestinations.slice(0, 6).map((d) => (
            <Link key={d.id} to={`/destinations/${d.slug}`}>{d.name}</Link>
          ))}
        </div>

        <div className="footer-column">
          <span className="eyebrow">EXPERIENCES</span>
          {travelStyles.slice(0, 6).map((s) => (
            <Link key={s.id} to={`/packages?style=${encodeURIComponent(s.id)}`}>{s.title}</Link>
          ))}
        </div>

        <div className="footer-column">
          <span className="eyebrow">COMPANY &amp; LEGAL</span>
          <Link to="/about">Our story</Link>
          <Link to="/plan-your-trip">Bespoke planning</Link>
          <Link to="/contact">Contact &amp; enquiries</Link>
          <Link to="/demo-login">Explore Admin Demo</Link>
          <Link to="/privacy">Privacy note</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Aurelia Journeys</span>
        <span>Original demonstration brand · Indicative INR sample pricing only</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Back to top <ArrowUp size={15} />
        </button>
      </div>
    </footer>
  );
}
