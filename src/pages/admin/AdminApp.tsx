import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  Compass,
  CreditCard,
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Receipt,
  Search,
  Settings,
  Shield,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { adminFetch, ROLE_CAN, type AdminUser } from '../../lib/adminApi';
import { AdminLoginPage } from './AdminLoginPage';
import { DashboardView, DestinationsView, PackagesView } from './AdminCatalogModules';
import { EnquiriesView, InboxView, TasksView } from './AdminCrmModules';
import { AnalyticsView, AutomationView } from './AdminAutomationModules';
import { BookingsView, PaymentsView, QuotationsView, RevenueView } from './AdminRevenueModules';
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

export default function AdminApp() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [navOpen, setNavOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchRes, setSearchRes] = useState<SearchResults | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<{ unread: number; items: NotifItem[] }>({ unread: 0, items: [] });
  const location = useLocation();

  useEffect(() => {
    document.title = 'Operations Console | Aurelia Journeys';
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
  }, []);

  useEffect(() => {
    adminFetch<{ user: AdminUser }>('auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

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
  }

  if (checking) return <div className="adm-empty">Checking session…</div>;
  if (!user) return <AdminLoginPage onAuthenticated={setUser} />;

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
            <small>ADMIN CONSOLE</small>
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
            <NavLink end to="/admin" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
              <LayoutDashboard size={15} /> Dashboard
            </NavLink>
            {ROLE_CAN(user.role, 'analytics') && (
              <NavLink to="/admin/analytics" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <BarChart3 size={15} /> CRM Analytics
              </NavLink>
            )}
          </div>

          <div className="adm-nav-group">
            <span>TRAVEL MANAGEMENT</span>
            {ROLE_CAN(user.role, 'destinations') && (
              <NavLink to="/admin/destinations" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <MapPin size={15} /> Destinations
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'packages') && (
              <NavLink to="/admin/packages" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Compass size={15} /> Packages &amp; Itineraries
              </NavLink>
            )}
          </div>

          {(ROLE_CAN(user.role, 'enquiries') || ROLE_CAN(user.role, 'customers') || ROLE_CAN(user.role, 'tasks') || ROLE_CAN(user.role, 'messages')) && (
            <div className="adm-nav-group">
              <span>CRM &amp; OPERATIONS</span>
              {ROLE_CAN(user.role, 'enquiries') && (
                <NavLink to="/admin/enquiries" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Inbox size={15} /> Leads &amp; Pipeline
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'tasks') && (
                <NavLink to="/admin/tasks" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <CheckSquare size={15} /> Follow-up Tasks
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'messages') && (
                <NavLink to="/admin/inbox" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <MessageSquare size={15} /> Inbox
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'customers') && (
                <NavLink to="/admin/customers" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Users size={15} /> Customers
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'quotations') && (
                <NavLink to="/admin/quotations" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <FileText size={15} /> Quotations
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'bookings') && (
                <NavLink to="/admin/bookings" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <Receipt size={15} /> Bookings
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'payments') && (
                <NavLink to="/admin/payments" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <CreditCard size={15} /> Payments
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'revenue') && (
                <NavLink to="/admin/revenue" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <BarChart3 size={15} /> Revenue
                </NavLink>
              )}
            </div>
          )}

          {(ROLE_CAN(user.role, 'journal') || ROLE_CAN(user.role, 'media')) && (
            <div className="adm-nav-group">
              <span>WEBSITE MANAGEMENT</span>
              {ROLE_CAN(user.role, 'journal') && (
                <NavLink to="/admin/journal" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <BookOpen size={15} /> Journal CMS
                </NavLink>
              )}
              {ROLE_CAN(user.role, 'media') && (
                <NavLink to="/admin/media" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                  <ImageIcon size={15} /> Media Library
                </NavLink>
              )}
            </div>
          )}

          <div className="adm-nav-group">
            <span>BUSINESS</span>
            {ROLE_CAN(user.role, 'automations') && (
              <NavLink to="/admin/automation" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Workflow size={15} /> Automation
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'newsletter') && (
              <NavLink to="/admin/newsletter" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Mail size={15} /> Newsletter
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'settings') && (
              <NavLink to="/admin/settings" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Settings size={15} /> Settings
              </NavLink>
            )}
            {user.role === 'super_admin' && (
              <NavLink to="/admin/staff" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
                <Shield size={15} /> Staff &amp; Roles
              </NavLink>
            )}
            {ROLE_CAN(user.role, 'audit') && (
              <NavLink to="/admin/audit-logs" className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}>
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
                      {searchRes.destinations.map((d) => <Link key={d.id} to="/admin/destinations" onClick={() => setSearchQ('')}><span>{d.name}</span><span>{d.status}</span></Link>)}
                    </>
                  )}
                  {searchRes.packages.length > 0 && (
                    <>
                      <small>Packages</small>
                      {searchRes.packages.map((p) => <Link key={p.id} to="/admin/packages" onClick={() => setSearchQ('')}><span>{p.title}</span><span>{p.status}</span></Link>)}
                    </>
                  )}
                  {searchRes.enquiries.length > 0 && (
                    <>
                      <small>Leads</small>
                      {searchRes.enquiries.map((e) => <Link key={e.reference_number} to="/admin/enquiries" onClick={() => setSearchQ('')}><span>{e.reference_number} · {e.full_name}</span><span>{e.status}</span></Link>)}
                    </>
                  )}
                  {searchRes.customers.length > 0 && (
                    <>
                      <small>Customers</small>
                      {searchRes.customers.map((c) => <Link key={c.id} to="/admin/customers" onClick={() => setSearchQ('')}><span>{c.full_name}</span><span>{c.email}</span></Link>)}
                    </>
                  )}
                  {searchRes.journal.length > 0 && (
                    <>
                      <small>Journal</small>
                      {searchRes.journal.map((a) => <Link key={a.slug} to="/admin/journal" onClick={() => setSearchQ('')}><span>{a.title}</span><span>{a.status}</span></Link>)}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="adm-content">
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
          </Routes>
        </main>
      </div>
    </div>
  );
}
