import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext';
import { AuthProvider } from './components/AuthContext';
import { AdminAuthProvider, useAdminAuth } from './components/AdminAuthContext';
import AuthModal from './components/AuthModal';
import CompleteProfileModal from './components/CompleteProfileModal';
import { PublicNavProvider } from './components/PublicLayout';
import AdminLayout from './components/AdminLayout';
import DashboardPage from './pages/DashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import CategoriesPage from './pages/CategoriesPage';
import ArticlesPage from './pages/ArticlesPage';
import ArticleFormPage from './pages/ArticleFormPage';
import PollsPage from './pages/PollsPage';
import PollFormPage from './pages/PollFormPage';
import ModerationPage from './pages/ModerationPage';
import ContactsPage from './pages/ContactsPage';
import MiscPagesAdmin from './pages/MiscPagesAdmin';
import EventsPage from './pages/EventsPage';
import SponsorshipsPage from './pages/SponsorshipsPage';
import AdminTeamPage from './pages/AdminTeamPage';
import AdminLoginPage from './pages/AdminLoginPage';
import SuperAdminLoginPage from './pages/SuperAdminLoginPage';
import SuperAdminPage from './pages/SuperAdminPage';
import PublicHomePage from './pages/PublicHomePage';
import PublicCategoryPage from './pages/PublicCategoryPage';
import PublicArticlePage from './pages/PublicArticlePage';
import PublicEventPage from './pages/PublicEventPage';
import PublicEventsListPage from './pages/PublicEventsListPage';
import PublicContactPage from './pages/PublicContactPage';
import PublicInfoPage from './pages/PublicInfoPage';
import ProfilePage from './pages/ProfilePage';
import AuthPage from './pages/AuthPage';
import EmbedPollPage from './pages/EmbedPollPage';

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
            <AuthModal />
            <CompleteProfileModal />
          </BrowserRouter>
          </PublicNavProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
