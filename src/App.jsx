import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext';
import { AuthProvider } from './components/AuthContext';
import AuthModal from './components/AuthModal';
import AdminLayout from './components/AdminLayout';
import DashboardPage from './pages/DashboardPage';
import CategoriesPage from './pages/CategoriesPage';
import ArticlesPage from './pages/ArticlesPage';
import ArticleFormPage from './pages/ArticleFormPage';
import PollsPage from './pages/PollsPage';
import PollFormPage from './pages/PollFormPage';
import ModerationPage from './pages/ModerationPage';
import EventsPage from './pages/EventsPage';
import SponsorshipsPage from './pages/SponsorshipsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import SuperAdminPage from './pages/SuperAdminPage';
import AnalyticsPage from './pages/AnalyticsPage';
import PublicHomePage from './pages/PublicHomePage';
import PublicCategoryPage from './pages/PublicCategoryPage';
import PublicArticlePage from './pages/PublicArticlePage';
import PublicEventPage from './pages/PublicEventPage';
import PublicEventsListPage from './pages/PublicEventsListPage';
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

function AdminRoutes() {
  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/articles" element={<ArticlesPage />} />
        <Route path="/articles/new" element={<ArticleFormPage />} />
        <Route path="/articles/:id/edit" element={<ArticleFormPage />} />
        <Route path="/polls" element={<PollsPage />} />
        <Route path="/polls/new" element={<PollFormPage />} />
        <Route path="/polls/:id/edit" element={<PollFormPage />} />
        <Route path="/moderation" element={<ModerationPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/sponsorships" element={<SponsorshipsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/team" element={<AdminUsersPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Site */}
            <Route path="/" element={<PublicHomePage />} />
            <Route path="/category/:slug" element={<PublicCategoryPage />} />
            <Route path="/article/:slug" element={<PublicArticlePage />} />
            <Route path="/events" element={<PublicEventsListPage />} />
            <Route path="/event/:slug" element={<PublicEventPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/signup" element={<AuthPage initialMode="signup" />} />
            <Route path="/embed/poll/:id" element={<EmbedPollPage />} />

            {/* Super Admin (Create Admins only) */}
            <Route path="/super-admin" element={<SuperAdminPage />} />

            {/* Admin Panel */}
            <Route path="/admin/*" element={<AdminRoutes />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <AuthModal />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
