import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  Bell,
  BookOpen,
  CheckSquare,
  Compass,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Home as HomeIcon,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { adminFetch, ROLE_CAN, setAdminApiPrefix, type AdminUser } from '../../lib/adminApi';
import { AdminLoginPage } from './AdminLoginPage';
import { DashboardView, DestinationsView, PackagesView } from './AdminCatalogModules';
import { EnquiriesView, InboxView, TasksView } from './AdminCrmModules';
import { AnalyticsView, AutomationView } from './AdminAutomationModules';
import { BookingsView, PaymentsView, QuotationsView, RevenueView } from './AdminRevenueModules';
import {
  DemoAccommodationsView,
  DemoExperiencesView,
  DemoHomepageCmsView,
  DemoSeoView,
  DemoSimulatorView,
} from './DemoBonusModules';
import {
  AuditLogsView,
  CustomersView,
  JournalView,
  MediaView,
  NewsletterView,
  SettingsView,
  StaffView,
} from './AdminOpsModules';
import '../../styles/admin.css';

interface SearchResults {
  destinations: { id: string; slug: string; name: string; status: string }[];
  packages: { id: string; slug: string; title: string; status: string }[];
  enquiries: { reference_number: string; full_name: string; status: string }[];
  customers: { id: number; full_name: string; email: string }[];
  journal: { slug: string; title: string; status: string }[];
}

interface NotifItem {
  id: number; event_type: string; title: string; body: string; entity_type: string | null;
  entity_id: string | null; is_read: number; created_at: string;
}

const TOUR_STEPS: Array<{ title: string; body: string; path: string }> = [
  { title: 'Executive Dashboard', body: 'Monitor real-time KPIs, lead pipeline counts and recent audit logs populated from 100 fictional customers and 60 sample enquiries.', path: '' },
  { title: 'Destination Management', body: 'Create, edit, publish or archive destinations. Published changes immediately sync to your isolated Demo Website Preview.', path: '/destinations' },
  { title: 'Packages & Itineraries', body: 'Manage 40 sample packages, adjust pricing and edit day-wise itineraries right inside the builder.', path: '/packages' },
  { title: 'CRM & Lead Pipeline', body: 'Switch between Table and Kanban views, move leads across 13 stages, add notes and assign demo consultants.', path: '/enquiries' },
  { title: 'Quotations & PDFs', body: 'Build itemized minor-unit quotes and download genuine PDF proposals generated directly by the backend.', path: '/quotations' },
  { title: 'Quote & Payment Simulator', body: 'Test client quotation approval plus payment success/failure flows safely with zero real charges.', path: '/simulator' },
  { title: 'Website Homepage CMS', body: 'Edit hero headline, announcement banner and featured destination, then click Preview Website to see it live.', path: '/homepage-cms' },
  { title: 'Business Settings & Roles', body: 'Explore 6-role permissions, audit trail history and demo business configuration safely.', path: '/settings' },
  { title: 'Reset or Exit Anytime', body: 'Use Reset Demo in the top bar to restore original sample records without affecting any other visitor.', path: '' },
];

export default function AdminApp({ demoMode = false }: { demoMode?: boolean }) {
  // Set API routing mode synchronously so child effects never hit the wrong provider on cold load
  setAdminApiPrefix(demoMode ? 'demo/' : '');
  const basePath = demoMode ? '/demo-admin' : '/admin';
  const navigate = useNavigate();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [navOpen, setNavOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchRes, setSearchRes] = useState<SearchResults | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<{ unread: number; items: NotifItem[] }>({ unread: 0, items: [] });
  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [demoNotice, setDemoNotice] = useState('');
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const location = useLocation();

  useEffect(() => {
    setAdminApiPrefix(demoMode ? 'demo/' : '');
    return () => setAdminApiPrefix('');
  }, [demoMode]);

  useEffect(() => {
    document.title = demoMode ? 'Super Admin Demo | Aurelia Journeys' : 'Operations Console | Aurelia Journeys';
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    const prev = robots.getAttribute('content');
    robots.setAttribute('content', 'noindex, nofollow');
    return () => {
      if (prev) robots?.setAttribute('content', prev);
      else robots?.remove();
    };
  }, [demoMode]);

  useEffect(() => {
    setAdminApiPrefix(demoMode ? 'demo/' : '');
    setChecking(true);
    adminFetch<{ user: AdminUser }>('auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, [demoMode]);

  const loadNotifs = useCallback(() => {
    if (!user) return;
    adminFetch<{ unread: number; items: NotifItem[] }>('admin/notifications')
      .then(setNotifs)
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    loadNotifs();
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadNotifs();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [user, loadNotifs]);

  useEffect(() => {
    setNavOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user || searchQ.trim().length < 2) {
      setSearchRes(null);
      return;
    }
    const id = window.setTimeout(() => {
      adminFetch<SearchResults>(`admin/search?q=${encodeURIComponent(searchQ.trim())}`)
        .then(setSearchRes)
        .catch(() => setSearchRes(null));
    }, 200);
    return () => window.clearTimeout(id);
  }, [user, searchQ]);

  async function markAllRead() {
    await adminFetch('admin/notifications/read-all', { method: 'POST' });
    loadNotifs();
  }

  async function markRead(id: number) {
    await adminFetch(`admin/notifications/${id}/read`, { method: 'PATCH' });
    loadNotifs();
  }

  async function handleLogout() {
    try {
      await adminFetch('auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network error
    }
    setUser(null);
    if (demoMode) navigate('/');
  }

  async function confirmResetDemo() {
    setResetBusy(true);
    setDemoNotice('');
    try {
      await adminFetch('reset', { method: 'POST' });
      setResetOpen(false);
      setReloadTick((t) => t + 1);
      loadNotifs();
      setDemoNotice('Demo workspace restored to original synthetic records.');
      window.setTimeout(() => setDemoNotice(''), 4000);
    } catch (e) {
      setDemoNotice(e instanceof Error ? e.message : 'Unable to reset demo.');
    } finally {
      setResetBusy(false);
    }
  }

  function startTour() {
    setTourStep(0);
    navigate(`${basePath}${TOUR_STEPS[0].path}`);
  }
  function moveTour(delta: number) {
    if (tourStep === null) return;
    const next = tourStep + delta;
    if (next < 0 || next >= TOUR_STEPS.length) {
      setTourStep(null);
      return;
    }
    setTourStep(next);
    navigate(`${basePath}${TOUR_STEPS[next].path}`);
  }

  if (checking) return <div className="adm-empty">Checking session…</div>;
  if (!user) {
    if (demoMode) {
      return (
        <div className="demo-login-page">
          <div className="demo-login-card" style={{ textAlign: 'center' }}>
            <Sparkles size={24} color="#785936" style={{ margin: '0 auto 10px' }} />
            <h1 style={{ fontSize: 32 }}>Demo session needed</h1>
            <p>Launch a fresh isolated Super Admin demonstration session with one click — no password required.</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18 }}>
              <Link to="/demo-login" className="adm-btn">Launch Demo</Link>
              <Link to="/" className="adm-btn is-ghost">Return to Website</Link>
            </div>
          </div>
        </div>
      );
    }
    return <AdminLoginPage onAuthenticated={setUser} />;
  }

  const pageTitle = (() => {
    const p = location.pathname;
    if (p.includes('/destinations')) return 'Destinations CMS';
    if (p.includes('/packages')) return 'Packages & Itinerary Builder';
    if (p.includes('/enquiries')) return 'CRM Lead Pipeline';
    if (p.includes('/tasks')) return 'Follow-up Tasks';
    if (p.includes('/inbox')) return 'Communication Inbox';
    if (p.includes('/automation')) return 'Automation & Integrations';
    if (p.includes('/analytics')) return 'CRM Analytics';
    if (p.includes('/quotations')) return 'Quotations & Proposals';
    if (p.includes('/bookings')) return 'Bookings';
    if (p.includes('/payments')) return 'Payments & Refunds';
    if (p.includes('/revenue')) return 'Revenue Operations';
    if (p.includes('/customers')) return 'Customers & Consent';
    if (p.includes('/journal')) return 'Journal CMS';
    if (p.includes('/media')) return 'Media Library';
    if (p.includes('/newsletter')) return 'Newsletter Subscriptions';
    if (p.includes('/settings')) return 'Business Settings';
    if (p.includes('/staff')) return 'Staff & Permissions';
    if (p.includes('/experiences')) return 'Travel Experiences (Demo)';
    if (p.includes('/accommodations')) return 'Accommodations (Demo)';
    if (p.includes('/homepage-cms')) return 'Homepage CMS (Demo)';
    if (p.includes('/seo')) return 'SEO Management (Demo)';
    if (p.includes('/simulator')) return 'Approval & Payment Simulator';
    if (p.includes('/audit-logs')) return 'Audit Logs';
    return 'Executive Dashboard';
  })();

  const hasResults =
    searchRes &&
    (searchRes.destinations.length || searchRes.packages.length || searchRes.enquiries.length || searchRes.customers.length || searchRes.journal.length);

  return (
    <div className="adm-shell">
      <aside className={`adm-sidebar ${navOpen ? 'is-open' : ''}`} aria-label="Admin navigation">
        <div className="adm-brand">
          <div>
            <strong>Aurelia</strong>
            <small>{demoMode ? 'DEMO SANDBOX' : 'ADMIN CONSOLE'}</small>
          </div>
          {navOpen && (
            <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setNavOpen(false)} aria-label="Close navigation">
              <X size={14} />
            </button>
          )}
        </div>

        <nav>
          <div className="adm-nav-group">
            <span>OVERVIEW</span>
            <NavLink end to={basePath} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
              <LayoutDashboard size={15} /> Dashboard
            </NavLink>
            {ROLE_CAN(user.role, 'analytics') && (
              <NavLink to={`${basePath}/analytics`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <BarChart3 size={15} /> CRM Analytics
              </NavLink>
            )}
          </div>

          <div className="adm-nav-group">
            <span>TRAVEL MANAGEMENT</span>
            {ROLE_CAN(user.role, 'destinations') && (
              <NavLink to={`${basePath}/destinations`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <MapPin size={15} /> Destinations
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'packages') && (
              <NavLink to={`${basePath}/packages`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Compass size={15} /> Packages &amp; Itineraries
              </NavLink>
            )}
            {demoMode && (
              <>
                <NavLink to={`${basePath}/experiences`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Sparkles size={15} /> Experiences
                </NavLink>
                <NavLink to={`${basePath}/accommodations`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <BedDouble size={15} /> Accommodations
                </NavLink>
              </>
            )}
          </div>

          {(ROLE_CAN(user.role, 'enquiries') || ROLE_CAN(user.role, 'customers') || ROLE_CAN(user.role, 'tasks') || ROLE_CAN(user.role, 'messages')) && (
            <div className="adm-nav-group">
              <span>CRM &amp; OPERATIONS</span>
              {ROLE_CAN(user.role, 'enquiries') && (
                <NavLink to={`${basePath}/enquiries`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Inbox size={15} /> Leads &amp; Pipeline
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'tasks') && (
                <NavLink to={`${basePath}/tasks`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <CheckSquare size={15} /> Follow-up Tasks
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'messages') && (
                <NavLink to={`${basePath}/inbox`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <MessageSquare size={15} /> Inbox
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'customers') && (
                <NavLink to={`${basePath}/customers`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Users size={15} /> Customers
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'quotations') && (
                <NavLink to={`${basePath}/quotations`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <FileText size={15} /> Quotations
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'bookings') && (
                <NavLink to={`${basePath}/bookings`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Receipt size={15} /> Bookings
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'payments') && (
                <NavLink to={`${basePath}/payments`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <CreditCard size={15} /> Payments
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'revenue') && (
                <NavLink to={`${basePath}/revenue`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <BarChart3 size={15} /> Revenue
                </NavLink>
              )}
              {demoMode && (
                <NavLink to={`${basePath}/simulator`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Sparkles size={15} /> Simulate Flows
                </NavLink>
              )}
            </div>
          )}

          {(ROLE_CAN(user.role, 'journal') || ROLE_CAN(user.role, 'media')) && (
            <div className="adm-nav-group">
              <span>WEBSITE MANAGEMENT</span>
              {demoMode && (
                <>
                  <NavLink to={`${basePath}/homepage-cms`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                    <HomeIcon size={15} /> Homepage CMS
                  </NavLink>
                  <NavLink to={`${basePath}/seo`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                    <Globe size={15} /> SEO Manager
                  </NavLink>
                </>
              )}
              {ROLE_CAN(user.role, 'journal') && (
                <NavLink to={`${basePath}/journal`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <BookOpen size={15} /> Journal CMS
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'media') && (
                <NavLink to={`${basePath}/media`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <ImageIcon size={15} /> Media Library
                </NavLink>
              )}
            </div>
          )}

          <div className="adm-nav-group">
            <span>BUSINESS</span>
            {ROLE_CAN(user.role, 'automations') && (
              <NavLink to={`${basePath}/automation`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Workflow size={15} /> Automation
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'newsletter') && (
              <NavLink to={`${basePath}/newsletter`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Mail size={15} /> Newsletter
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'settings') && (
              <NavLink to={`${basePath}/settings`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Settings size={15} /> Settings
              </NavLink>
            )}
            {user.role === 'super_admin' && (
              <NavLink to={`${basePath}/staff`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Shield size={15} /> Staff &amp; Roles
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'audit') && (
              <NavLink to={`${basePath}/audit-logs`} className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Shield size={15} /> Audit Logs
              </NavLink>
            )}
          </div>
        </nav>

        <div className="adm-sidebar-foot">
          <div className="adm-user-chip">
            <strong>{user.fullName}</strong>
            <small>{user.role.replace('_', ' ')}</small>
          </div>
          <Link to="/" className="adm-nav-link" style={{ fontSize: 12 }}>View public website</Link>
          <button type="button" className="adm-nav-link" style={{ border: 0, background: 'transparent', cursor: 'pointer' }} onClick={handleLogout}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      <div className="adm-main">
        {demoMode && (
          <div className="demo-bar" role="region" aria-label="Demo mode controls">
            <div>
              <strong>Demo Mode — Explore freely</strong>
              <span>Changes stay inside your isolated session and never affect live business operations.</span>
            </div>
            <div className="demo-bar-actions">
              <button type="button" className="demo-bar-btn" onClick={startTour}>
                <HelpCircle size={13} /> Guided Tour
              </button>
              <Link to="/demo-preview" className="demo-bar-btn is-accent">
                <ExternalLink size={13} /> Preview Website
              </Link>
              <button type="button" className="demo-bar-btn" onClick={() => setResetOpen(true)}>
                <RotateCcw size={13} /> Reset Demo
              </button>
              <button type="button" className="demo-bar-btn is-exit" onClick={handleLogout}>
                Exit Demo
              </button>
            </div>
          </div>
        )}
        {demoNotice && (
          <div role="status" style={{ padding: '8px 18px', background: '#eaf4ef', color: '#10272b', fontSize: 12, borderBottom: '1px solid #c5dfd3' }}>
            {demoNotice}
          </div>
        )}
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button type="button" className="adm-menu-btn" onClick={() => setNavOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <h1>{pageTitle}</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="adm-notif-btn"
                aria-label={`Notifications (${notifs.unread} unread)`}
                onClick={() => { setNotifOpen((o) => !o); if (!notifOpen) loadNotifs(); }}
              >
                <Bell size={16} />
                {notifs.unread > 0 && <span className="adm-badge">{notifs.unread}</span>}
              </button>
              {notifOpen && (
                <div className="adm-notif-panel" role="region" aria-label="Notifications">
                  <div className="adm-panel-head" style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: 13 }}>Notifications</strong>
                    {notifs.unread > 0 && <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={markAllRead}>Mark all read</button>}
                  </div>
                  {notifs.items.length ? notifs.items.map((n) => (
                    <div key={n.id} className={`adm-notif-item ${n.is_read ? '' : 'is-unread'}`}>
                      <div>
                        <strong>{n.title}</strong>
                        <small>{n.body}</small>
                      </div>
                      {!n.is_read && <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => markRead(n.id)}>Read</button>}
                    </div>
                  )) : <div className="adm-empty" style={{ padding: 14 }}>No notifications yet.</div>}
                </div>
              )}
            </div>

            <div className="adm-search-box">
              <Search size={15} aria-hidden="true" />
              <input
                placeholder="Search console…"
                value={searchQ}
                aria-label="Global admin search"
                onChange={(e) => setSearchQ(e.target.value)}
              />
              {hasResults && searchRes && (
                <div className="adm-search-results">
                  {searchRes.destinations.length > 0 && (
                    <>
                      <small>Destinations</small>
                      {searchRes.destinations.map((d) => <Link key={d.id} to={`${basePath}/destinations`} onClick={() => setSearchQ('')}><span>{d.name}</span><span>{d.status}</span></Link>)}
                    </>
                  )}
                  {searchRes.packages.length > 0 && (
                    <>
                      <small>Packages</small>
                      {searchRes.packages.map((p) => <Link key={p.id} to={`${basePath}/packages`} onClick={() => setSearchQ('')}><span>{p.title}</span><span>{p.status}</span></Link>)}
                    </>
                  )}
                  {searchRes.enquiries.length > 0 && (
                    <>
                      <small>Leads</small>
                      {searchRes.enquiries.map((e) => <Link key={e.reference_number} to={`${basePath}/enquiries`} onClick={() => setSearchQ('')}><span>{e.reference_number} · {e.full_name}</span><span>{e.status}</span></Link>)}
                    </>
                  )}
                  {searchRes.customers.length > 0 && (
                    <>
                      <small>Customers</small>
                      {searchRes.customers.map((c) => <Link key={c.id} to={`${basePath}/customers`} onClick={() => setSearchQ('')}><span>{c.full_name}</span><span>{c.email}</span></Link>)}
                    </>
                  )}
                  {searchRes.journal.length > 0 && (
                    <>
                      <small>Journal</small>
                      {searchRes.journal.map((a) => <Link key={a.slug} to={`${basePath}/journal`} onClick={() => setSearchQ('')}><span>{a.title}</span><span>{a.status}</span></Link>)}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="adm-content" key={reloadTick}>
          <Routes>
            <Route index element={<DashboardView />} />
            <Route path="analytics" element={<AnalyticsView />} />
            <Route path="destinations" element={<DestinationsView user={user} />} />
            <Route path="packages" element={<PackagesView user={user} />} />
            <Route path="enquiries" element={<EnquiriesView user={user} />} />
            <Route path="tasks" element={<TasksView user={user} />} />
            <Route path="inbox" element={<InboxView user={user} />} />
            <Route path="customers" element={<CustomersView user={user} />} />
            <Route path="quotations" element={<QuotationsView user={user} />} />
            <Route path="bookings" element={<BookingsView user={user} />} />
            <Route path="payments" element={<PaymentsView user={user} />} />
            <Route path="revenue" element={<RevenueView />} />
            <Route path="automation" element={<AutomationView />} />
            <Route path="journal" element={<JournalView user={user} />} />
            <Route path="media" element={<MediaView />} />
            <Route path="newsletter" element={<NewsletterView />} />
            <Route path="settings" element={<SettingsView />} />
            <Route path="staff" element={<StaffView />} />
            <Route path="audit-logs" element={<AuditLogsView />} />
            {demoMode && (
              <>
                <Route path="experiences" element={<DemoExperiencesView />} />
                <Route path="accommodations" element={<DemoAccommodationsView />} />
                <Route path="homepage-cms" element={<DemoHomepageCmsView />} />
                <Route path="seo" element={<DemoSeoView />} />
                <Route path="simulator" element={<DemoSimulatorView />} />
              </>
            )}
          </Routes>
        </main>
      </div>

      {demoMode && resetOpen && (
        <div className="demo-modal-scrim" role="dialog" aria-modal="true" aria-labelledby="demo-reset-title">
          <div className="demo-modal-box">
            <h2 id="demo-reset-title" style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '0 0 8px' }}>Reset demo workspace?</h2>
            <p style={{ fontSize: 13, color: '#505b59', margin: '0 0 18px' }}>
              This restores the original synthetic records for <strong>your session only</strong> and clears your demo edits. Other visitors and live production data are unaffected.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="adm-btn is-ghost" onClick={() => setResetOpen(false)}>Cancel</button>
              <button type="button" className="adm-btn" disabled={resetBusy} onClick={confirmResetDemo}>
                {resetBusy ? 'Resetting…' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {demoMode && tourStep !== null && (
        <aside className="demo-tour-card" role="dialog" aria-label="Guided demo tour">
          <small>GUIDED TOUR · STEP {tourStep + 1} OF {TOUR_STEPS.length}</small>
          <h3>{TOUR_STEPS[tourStep].title}</h3>
          <p>{TOUR_STEPS[tourStep].body}</p>
          <div className="demo-tour-actions">
            <button type="button" className="demo-bar-btn is-exit" onClick={() => setTourStep(null)}>
              Exit Tour
            </button>
            <div style={{ display: 'flex', gap: 6 }}>
              {tourStep > 0 && (
                <button type="button" className="demo-bar-btn" onClick={() => moveTour(-1)}>
                  Previous
                </button>
              )}
              <button type="button" className="demo-bar-btn is-accent" onClick={() => (tourStep === TOUR_STEPS.length - 1 ? setTourStep(null) : moveTour(1))}>
                {tourStep === TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}
              </button>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
