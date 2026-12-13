import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { staffApi, StaffUser } from '../services/api';

interface AuthContextType {
  user: StaffUser | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const TOKEN_KEY = 'abraham_staff_portal_token';
const ALLOWED_ROLES = ['admin', 'doctor', 'staff'];

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verify = async () => {
      const stored = localStorage.getItem(TOKEN_KEY);
      if (stored) {
        const res = await staffApi.getMe(stored);
        if (res.success && res.user && ALLOWED_ROLES.includes(res.user.role)) {
          setUser(res.user);
          setToken(stored);
        } else {
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
          setToken(null);
        }
      }
      setLoading(false);
    };
    verify();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await staffApi.login(email, password);
    if (res.success && res.token && res.user) {
      if (!ALLOWED_ROLES.includes(res.user.role)) {
        return {
          success: false,
          error: 'Access denied. This portal is restricted to Doctors, Staff, and Administrators.'
        };
      }
      localStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setUser(res.user);
      return { success: true };
    }
    return { success: false, error: res.error || 'Invalid credentials.' };
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
