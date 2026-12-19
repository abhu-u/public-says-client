import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import { isBasicProfileComplete } from '../utils/profileOptions';

const AuthContext = createContext(null);
const INCOMPLETE_PROFILE_KEY = 'public_says_incomplete_profile';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [needsProfileModal, setNeedsProfileModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('public_says_token');
    if (!token) {
      localStorage.removeItem(INCOMPLETE_PROFILE_KEY);
      setUser(null);
      setNeedsProfileModal(false);
      setLoading(false);
      return null;
    }
    try {
      const res = await api.auth.me();
      const loadedUser = res.user;
      setUser(loadedUser);
      const isVoter = !loadedUser?.role || loadedUser.role === 'user';
      const pendingProfile =
        localStorage.getItem(INCOMPLETE_PROFILE_KEY) === '1' ||
        (loadedUser?.authProvider === 'google' &&
          isVoter &&
          !isBasicProfileComplete(loadedUser));
      if (pendingProfile && !isBasicProfileComplete(loadedUser)) {
        localStorage.setItem(INCOMPLETE_PROFILE_KEY, '1');
        setNeedsProfileModal(true);
      } else {
        localStorage.removeItem(INCOMPLETE_PROFILE_KEY);
        setNeedsProfileModal(false);
      }
      return loadedUser;
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        localStorage.removeItem('public_says_token');
        localStorage.removeItem(INCOMPLETE_PROFILE_KEY);
        setUser(null);
        setNeedsProfileModal(false);
      }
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

  const closeProfileModal = () => {
    if (!isBasicProfileComplete(user)) return;
    localStorage.removeItem(INCOMPLETE_PROFILE_KEY);
    setNeedsProfileModal(false);
  };

  const handleAuthSuccess = (token, newUser, options = {}) => {
    localStorage.setItem('public_says_token', token);
    setUser(newUser);
    setAuthModalOpen(false);
    const isVoter = !newUser?.role || newUser.role === 'user';
    const shouldPromptProfile =
      isVoter &&
      ((options.isNew && !isBasicProfileComplete(newUser)) ||
        (newUser?.authProvider === 'google' && !isBasicProfileComplete(newUser)));
    if (shouldPromptProfile) {
      localStorage.setItem(INCOMPLETE_PROFILE_KEY, '1');
      setNeedsProfileModal(true);
    } else {
      localStorage.removeItem(INCOMPLETE_PROFILE_KEY);
      setNeedsProfileModal(false);
    }
    const cb = pendingAction;
    setPendingAction(null);
    if (typeof cb === 'function') {
      cb(newUser);
    }
  };

  const logout = () => {
    localStorage.removeItem('public_says_token');
    localStorage.removeItem(INCOMPLETE_PROFILE_KEY);
    setNeedsProfileModal(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authModalOpen,
        needsProfileModal,
        openAuthModal,
        closeAuthModal,
        closeProfileModal,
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

