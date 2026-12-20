import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext';
import { AuthProvider } from './components/AuthContext';
import { AdminAuthProvider, useAdminAuth } from './components/AdminAuthContext';
import AuthModal from './components/AuthModal';
import CompleteProfileModal from './components/CompleteProfileModal';
import { PublicNavProvider } from './components/PublicLayout';
import PublicHomePage from './pages/PublicHomePage';

// Lazy-loaded public & account pages (keeps initial bundle small)
const PublicCategoryPage = lazy(() => import('./pages/PublicCategoryPage'));
const PublicArticlePage = lazy(() => import('./pages/PublicArticlePage'));
const PublicEventPage = lazy(() => import('./pages/PublicEventPage'));
const PublicEventsListPage = lazy(() => import('./pages/PublicEventsListPage'));
const PublicContactPage = lazy(() => import('./pages/PublicContactPage'));
const PublicInfoPage = lazy(() => import('./pages/PublicInfoPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const EmbedPollPage = lazy(() => import('./pages/EmbedPollPage'));

// Lazy-loaded Admin & Super Admin panels (not downloaded by regular readers)
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const ArticlesPage = lazy(() => import('./pages/ArticlesPage'));
const ArticleFormPage = lazy(() => import('./pages/ArticleFormPage'));
const PollsPage = lazy(() => import('./pages/PollsPage'));
const PollFormPage = lazy(() => import('./pages/PollFormPage'));
const ModerationPage = lazy(() => import('./pages/ModerationPage'));
const ContactsPage = lazy(() => import('./pages/ContactsPage'));
const MiscPagesAdmin = lazy(() => import('./pages/MiscPagesAdmin'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const SponsorshipsPage = lazy(() => import('./pages/SponsorshipsPage'));
const AdminTeamPage = lazy(() => import('./pages/AdminTeamPage'));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const SuperAdminLoginPage = lazy(() => import('./pages/SuperAdminLoginPage'));
const SuperAdminPage = lazy(() => import('./pages/SuperAdminPage'));

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-caption">
        <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
        Loading…
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

function RequireAdmin({ children }) {
  const { adminUser, adminLoading } = useAdminAuth();
  const location = useLocation();
  if (adminLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-xs font-semibold text-caption">
        Verifying admin session…
      </div>
    );
  }
  if (!adminUser) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }
  return children;
}

function RequireSuperAdmin({ children }) {
  const { adminUser, adminLoading } = useAdminAuth();
  if (adminLoading) {
    return (
      <div className="min-h-screen bg-[#001236] flex items-center justify-center text-xs font-semibold text-white/75">
        Verifying Super Admin session…
      </div>
    );
  }
  if (!adminUser || adminUser.role !== 'super_admin') {
    return <Navigate to="/super-admin/login" replace />;
  }
  return children;
}

function AdminRoutes() {
  return (
    <RequireAdmin>
      <AdminLayout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/articles" element={<ArticlesPage />} />
          <Route path="/articles/new" element={<ArticleFormPage />} />
          <Route path="/articles/:id/edit" element={<ArticleFormPage />} />
          <Route path="/polls" element={<PollsPage />} />
          <Route path="/polls/new" element={<PollFormPage />} />
          <Route path="/polls/:id/edit" element={<PollFormPage />} />
          <Route path="/moderation" element={<ModerationPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/prioritization" element={<SponsorshipsPage />} />
          <Route path="/sponsorships" element={<SponsorshipsPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/misc" element={<MiscPagesAdmin />} />
          <Route
            path="/admins"
            element={
              <RequireSuperAdmin>
                <AdminTeamPage />
              </RequireSuperAdmin>
            }
          />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </AdminLayout>
    </RequireAdmin>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AdminAuthProvider>
          <PublicNavProvider>
            <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<RouteFallback />}>
            <Routes>
              {/* Public Site */}
              <Route path="/" element={<PublicHomePage />} />
              <Route path="/category/:slug" element={<PublicCategoryPage />} />
              <Route path="/article/:slug" element={<PublicArticlePage />} />
              <Route path="/events" element={<PublicEventsListPage />} />
              <Route path="/event/:slug" element={<PublicEventPage />} />
              <Route path="/contact" element={<PublicContactPage />} />
              <Route path="/about" element={<PublicInfoPage slug="about-us" />} />
              <Route path="/privacy-policy" element={<PublicInfoPage slug="privacy-policy" />} />
              <Route path="/terms-of-service" element={<PublicInfoPage slug="terms-of-service" />} />
              <Route path="/community-guidelines" element={<PublicInfoPage slug="community-guidelines" />} />
              <Route path="/editorial-guidelines" element={<PublicInfoPage slug="editorial-guidelines" />} />
              <Route path="/poll-methodology" element={<PublicInfoPage slug="poll-methodology" />} />
              <Route path="/page/:slug" element={<PublicInfoPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/login" element={<AuthPage initialMode="login" />} />
              <Route path="/signup" element={<AuthPage initialMode="signup" />} />
              <Route path="/embed/poll/:id" element={<EmbedPollPage />} />

              {/* Super Admin Portal */}
              <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
              <Route
                path="/super-admin"
                element={
                  <RequireSuperAdmin>
                    <SuperAdminPage />
                  </RequireSuperAdmin>
                }
              />

              {/* Admin Panel */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/*" element={<AdminRoutes />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
            <AuthModal />
            <CompleteProfileModal />
          </BrowserRouter>
          </PublicNavProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
