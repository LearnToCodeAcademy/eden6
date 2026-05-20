import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';

const firebaseConfig = {
  apiKey: 'AIzaSyBaSgC6cfjpH-_6p2OqwiVPH2zHUXVoLag',
  authDomain: 'eden-novel.firebaseapp.com',
  projectId: 'eden-novel',
  storageBucket: 'eden-novel.firebasestorage.app',
  messagingSenderId: '149880092103',
  appId: '1:149880092103:android:2fd2b18a06fddf4e1355e2',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

interface AuthState {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  cloudSyncEnabled: boolean;
  authReady: boolean;
  signInWithGoogle: () => Promise<void>;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
  linkGoogleAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

function isNativePlatform(): boolean {
  try {
    const nav = navigator.userAgent;
    return /android/i.test(nav) && typeof (window as any).Capacitor !== 'undefined';
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const guestMode = localStorage.getItem('eden_guest_mode') === 'true';
    if (guestMode) {
      setIsGuest(true);
      setLoading(false);
      setAuthReady(true);
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
      setAuthReady(true);
      if (firebaseUser) setIsGuest(false);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    try {
      if (isNativePlatform()) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
      localStorage.removeItem('eden_guest_mode');
      setIsGuest(false);
    } catch (err) {
      console.error('Google sign-in failed:', err);
    }
  };

  const continueAsGuest = () => {
    localStorage.setItem('eden_guest_mode', 'true');
    setIsGuest(true);
  };

  const logout = async () => {
    await signOut(auth);
    localStorage.removeItem('eden_guest_mode');
    setUser(null);
    setIsGuest(false);
    setAuthReady(false);
    setTimeout(() => setAuthReady(true), 100);
  };

  const linkGoogleAccount = async () => {
    await signInWithGoogle();
  };

  const cloudSyncEnabled = !!user && !isGuest;

  return (
    <AuthContext.Provider value={{
      user, loading, isGuest, cloudSyncEnabled, authReady,
      signInWithGoogle, continueAsGuest, logout, linkGoogleAccount,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
