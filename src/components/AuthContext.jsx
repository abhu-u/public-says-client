import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('public_says_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await api.auth.me();
      setUser(res.user);
      return res.user;
    } catch {
      localStorage.removeItem('public_says_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const openAuthModal = (onSuccess = null) => {
    setPendingAction(() => onSuccess);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
    setPendingAction(null);
  };

  const handleAuthSuccess = (token, newUser) => {
    localStorage.setItem('public_says_token', token);
    setUser(newUser);
    setAuthModalOpen(false);
    const cb = pendingAction;
    setPendingAction(null);
    if (typeof cb === 'function') {
      cb(newUser);
    }
  };

  const logout = () => {
    localStorage.removeItem('public_says_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        handleAuthSuccess,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

