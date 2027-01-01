import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { adminFetch, type AdminUser } from '../../lib/adminApi';

export function AdminLoginPage({ onAuthenticated }: { onAuthenticated: (user: AdminUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await adminFetch<{ authenticated: boolean; user: AdminUser }>('auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="adm-login-page">
      <div className="adm-login-card">
        <Lock size={22} color="#785936" aria-hidden="true" />
        <span className="eyebrow">AURELIA JOURNEYS · OPERATIONS</span>
        <h1>Admin sign in</h1>
        <p>Use an authorized staff account provisioned via the server CLI.</p>
        <form className="adm-login-form" onSubmit={handleSubmit} noValidate>
          <label className="adm-field">
            Staff email
            <input
              className="adm-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
            />
          </label>
          <label className="adm-field">
            Password
            <input
              className="adm-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
            />
          </label>
          {error && <div className="adm-error" role="alert">{error}</div>}
          <button type="submit" className="adm-btn" disabled={busy} style={{ width: '100%', justifyContent: 'center', height: 42 }}>
            {busy ? 'Verifying…' : 'Sign in to console'}
          </button>
        </form>
        <p className="adm-login-note">
          Sessions use server-stored SHA-256 opaque tokens inside HttpOnly cookies. No default credentials exist. Provision an initial admin with <code>npm run admin:create</code>. <Link to="/" style={{ textDecoration: 'underline', color: '#10272b' }}>Return to public site</Link>.
        </p>
      </div>
    </div>
  );
}
