import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, LogOut, LayoutDashboard, ExternalLink } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import AdminAccountsManager from '../components/AdminAccountsManager';
import { useAdminAuth } from '../components/AdminAuthContext';

export default function SuperAdminPage() {
  const navigate = useNavigate();
  const { adminUser, logoutAdmin } = useAdminAuth();

  const handleLogout = () => {
    logoutAdmin();
    navigate('/super-admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      {/* Dedicated Ink Navy Super Admin Header */}
      <header className="bg-[#001A4D] text-white border-b border-white/10">
        <div className="h-1 w-full bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00]" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/super-admin" className="shrink-0">
              <BrandLogo darkBg compact />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-[#FF6B9D]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Super Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 border border-white/15 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin Studio</span>
            </Link>
            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 border border-white/15 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FF2F75]/20 border border-[#FF2F75]/40 text-xs font-semibold text-white hover:bg-[#FF2F75] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              Root Access Management
            </p>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink mt-0.5">
              Super Admin &amp; Admin Provisioning
            </h1>
            <p className="text-sm text-muted mt-1 max-w-2xl">
              Create, suspend, or remove Admin accounts. Only Super Admins can provision and manage admin access.
            </p>
          </div>
          {adminUser && (
            <div className="px-3.5 py-2 rounded-lg bg-white border border-border text-xs text-muted shrink-0">
              Signed in as <strong className="text-ink">{adminUser.name}</strong> ({adminUser.email})
            </div>
          )}
        </div>

        <AdminAccountsManager currentAdmin={adminUser} allowSuperAdminCreation />
      </main>
    </div>
  );
}
