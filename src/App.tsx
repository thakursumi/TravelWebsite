import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageSkeleton, ToastProvider } from './components/ui';
import { Footer, Header, PageTransition, WishlistProvider } from './components/Shared';

const Home = lazy(() => import('./pages/Home'));
const Destinations = lazy(() => import('./pages/DestinationsPage'));
const Destination = lazy(() => import('./pages/DestinationDetailPage'));
const Packages = lazy(() => import('./pages/PackagesPage'));
const Package = lazy(() => import('./pages/PackageDetailPage'));
const Planner = lazy(() => import('./pages/PlannerPage'));
const Contact = lazy(() => import('./pages/ContactPage'));
const QuotationPortal = lazy(() => import('./pages/QuotationPortalPage'));
const AdminApp = lazy(() => import('./pages/admin/AdminApp'));
const DemoLogin = lazy(() => import('./pages/DemoLoginPage'));
const DemoPreview = lazy(() => import('./pages/DemoPreviewPage'));
const Pages = () => import('./pages/Pages');
const Experiences = lazy(() => Pages().then((x) => ({ default: x.ExperiencesPage })));
const About = lazy(() => Pages().then((x) => ({ default: x.AboutPage })));
const Journal = lazy(() => Pages().then((x) => ({ default: x.JournalPage })));
const Article = lazy(() => Pages().then((x) => ({ default: x.ArticlePage })));
const Privacy = lazy(() => Pages().then((x) => ({ default: x.PrivacyPage })));
const NotFound = lazy(() => Pages().then((x) => ({ default: x.NotFoundPage })));

function Site() {
  const location = useLocation();
  const isPortal = location.pathname.startsWith('/q/');
  if (isPortal) {
    return (
      <ToastProvider>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Routes location={location}>
              <Route path="/q/:token" element={<QuotationPortal />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </ToastProvider>
    );
  }
  const isDemoLogin = location.pathname === '/demo-login';
  if (isDemoLogin) {
    return (
      <ToastProvider>
        <ErrorBoundary resetKey="/demo-login">
          <Suspense fallback={<PageSkeleton />}>
            <Routes location={location}>
              <Route path="/demo-login" element={<DemoLogin />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </ToastProvider>
    );
  }
  const isDemoPreview = location.pathname === '/demo-preview';
  if (isDemoPreview) {
    return (
      <ToastProvider>
        <ErrorBoundary resetKey="/demo-preview">
          <Suspense fallback={<PageSkeleton />}>
            <Routes location={location}>
              <Route path="/demo-preview" element={<DemoPreview />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </ToastProvider>
    );
  }
  const isDemoAdmin = location.pathname.startsWith('/demo-admin');
  if (isDemoAdmin) {
    return (
      <ToastProvider>
        <ErrorBoundary resetKey="/demo-admin">
          <Suspense fallback={<PageSkeleton />}>
            <Routes location={location}>
              <Route path="/demo-admin/*" element={<AdminApp demoMode />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </ToastProvider>
    );
  }
  const isAdmin = location.pathname.startsWith('/admin');
  if (isAdmin) {
    return (
      <ToastProvider>
        <ErrorBoundary resetKey="/admin">
          <Suspense fallback={<PageSkeleton />}>
            <Routes location={location}>
              <Route path="/admin/*" element={<AdminApp />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </ToastProvider>
    );
  }
  return (
    <ToastProvider>
      <WishlistProvider>
        <Header />
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <PageTransition key={location.pathname}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/destinations" element={<Destinations />} />
                <Route path="/destinations/:slug" element={<Destination />} />
                <Route path="/packages" element={<Packages />} />
                <Route path="/packages/:slug" element={<Package />} />
                <Route path="/plan-your-trip" element={<Planner />} />
                <Route path="/experiences" element={<Experiences />} />
                <Route path="/about" element={<About />} />
                <Route path="/journal" element={<Journal />} />
                <Route path="/journal/:slug" element={<Article />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </PageTransition>
          </Suspense>
        </ErrorBoundary>
        <Footer />
      </WishlistProvider>
    </ToastProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <MotionConfig reducedMotion="user">
          <Site />
        </MotionConfig>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
