import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';

const AdminAuthContext = createContext(null);

export const ADMIN_TOKEN_KEY = 'public_says_admin_token';

export function AdminAuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(null);
  const [adminLoading, setAdminLoading] = useState(true);

  const refreshAdmin = useCallback(async () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) {
      setAdminUser(null);
      setAdminLoading(false);
      return null;
    }
    try {
      const res = await api.adminAuth.me();
      setAdminUser(res.admin);
      return res.admin;
    } catch {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      setAdminUser(null);
      return null;
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAdmin();
  }, [refreshAdmin]);

  const setAdminSession = (token, admin) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    setAdminUser(admin);
  };

  const loginAdmin = async ({ email, password, portal = 'admin' }) => {
    const res = await api.adminAuth.login({ email, password, portal });
    setAdminSession(res.token, res.admin);
    return res.admin;
  };

  const setupInitialSuperAdmin = async (payload) => {
    const res = await api.adminAuth.setupInitialSuperAdmin(payload);
    setAdminSession(res.token, res.admin);
    return res.admin;
  };

  const logoutAdmin = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminUser(null);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        adminLoading,
        loginAdmin,
        logoutAdmin,
        refreshAdmin,
        setupInitialSuperAdmin,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
