import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile } from '../types';
import { authService } from '../services/authService';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  updateProfile: (displayName: string) => Promise<void>;
  updateAvatar: (photoURL: string) => Promise<void>;
  updatePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = authService.onAuthChange((userProfile) => {
      setUser(userProfile);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const userProfile = await authService.signIn(email, password);
    setUser(userProfile);
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const userProfile = await authService.signUp(email, password, displayName);
    setUser(userProfile);
  };

  const updateProfile = async (displayName: string) => {
    if (!user) return;
    const updatedProfile = await authService.updateProfile(user.uid, displayName);
    setUser(updatedProfile);
  };

  const updateAvatar = async (photoURL: string) => {
    if (!user) return;
    const updatedProfile = await authService.updateAvatar(user.uid, photoURL);
    setUser(updatedProfile);
  };

  const updatePassword = async (oldPassword: string, newPassword: string) => {
    if (!user) return;
    await authService.updatePassword(user.uid, oldPassword, newPassword);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, signIn, signUp, updateProfile, updateAvatar, updatePassword, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
