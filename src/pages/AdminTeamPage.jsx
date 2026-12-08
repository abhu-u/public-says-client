import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import AdminAccountsManager from '../components/AdminAccountsManager';
import { useAdminAuth } from '../components/AdminAuthContext';

export default function AdminTeamPage() {
  const { adminUser } = useAdminAuth();
  const isSuperAdmin = adminUser?.role === 'super_admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Access &amp; Team
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight mt-0.5">
            Manage Admins
          </h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Add new Admin accounts, manage access status, or rotate your own password.
          </p>
        </div>

        {isSuperAdmin && (
          <Link
            to="/super-admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#001A4D] text-white text-xs font-semibold hover:opacity-90 transition-opacity shrink-0"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF8533]" />
            Open Super Admin Console
          </Link>
        )}
      </div>

      <AdminAccountsManager currentAdmin={adminUser} allowSuperAdminCreation={false} />
    </div>
  );
}
