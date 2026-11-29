import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type {
  AppLanguage,
  GuidedExercise,
  SavedAiCourse,
  StudentProfile,
  UserBadge,
  UserRole,
} from '../types/app';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: StudentProfile | null;
  exercises: GuidedExercise[];
  badges: UserBadge[];
  aiCourses: SavedAiCourse[];
  loading: boolean;
  authError: string | null;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  darkMode: boolean;
  toggleDarkMode: () => void;
  signInWithGoogle: (intendedRole?: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  setExercises: React.Dispatch<React.SetStateAction<GuidedExercise[]>>;
  setAiCourses: React.Dispatch<React.SetStateAction<SavedAiCourse[]>>;
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile | null>>;
  setBadges: React.Dispatch<React.SetStateAction<UserBadge[]>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [exercises, setExercises] = useState<GuidedExercise[]>([]);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [aiCourses, setAiCourses] = useState<SavedAiCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [language, setLanguageState] = useState<AppLanguage>('fr');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const tokenRef = useRef<string | null>(null);
  const pendingRoleRef = useRef<UserRole | null>(null);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language === 'ar' ? 'ar-TN' : 'fr';
  }, [language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const getFreshToken = useCallback(async (userOverride?: User | null): Promise<string> => {
    const activeUser = userOverride ?? auth.currentUser;
    if (!activeUser) {
      throw new Error('Not authenticated');
    }
    const token = await activeUser.getIdToken();
    tokenRef.current = token;
    return token;
  }, []);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const token = await getFreshToken();
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [getFreshToken]
  );

  const loadUserWorkspace = useCallback(
    async (user: User) => {
      try {
        const token = await getFreshToken(user);

        if (pendingRoleRef.current) {
          const chosenRole = pendingRoleRef.current;
          pendingRoleRef.current = null;
          await fetch('/api/me', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ role: chosenRole }),
          });
        }

        const res = await fetch('/api/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load profile');
        }
        setProfile(data.user);
        setExercises(data.exercises || []);
        setBadges(data.badges || []);
        setAiCourses(data.aiCourses || []);
        if (data.user?.preferredLang === 'ar' || data.user?.preferredLang === 'fr') {
          setLanguageState(data.user.preferredLang);
        }
        setAuthError(null);
      } catch (err: unknown) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to load workspace'
        );
      }
    },
    [getFreshToken]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadUserWorkspace(user);
      } else {
        tokenRef.current = null;
        setProfile(null);
        setExercises([]);
        setBadges([]);
        setAiCourses([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [loadUserWorkspace]);

  const refreshData = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserWorkspace(auth.currentUser);
    }
  }, [loadUserWorkspace]);

  const setLanguage = useCallback(
    async (lang: AppLanguage) => {
      setLanguageState(lang);
      if (auth.currentUser) {
        try {
          const data = await apiFetch<{ user: StudentProfile }>('/api/me', {
            method: 'PATCH',
            body: JSON.stringify({ preferredLang: lang }),
          });
          setProfile(data.user);
        } catch {
          // Keep UI language responsive
        }
      }
    },
    [apiFetch]
  );

  const signInWithGoogle = useCallback(async (intendedRole?: UserRole) => {
    setAuthError(null);
    pendingRoleRef.current = intendedRole ?? null;
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: unknown) {
      pendingRoleRef.current = null;
      const msg =
        err instanceof Error ? err.message : 'Google Sign-In failed';
      setAuthError(msg);
    }
  }, []);

  const logout = useCallback(async () => {
    pendingRoleRef.current = null;
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        exercises,
        badges,
        aiCourses,
        loading,
        authError,
        language,
        setLanguage,
        darkMode,
        toggleDarkMode,
        signInWithGoogle,
        logout,
        refreshData,
        apiFetch,
        setExercises,
        setAiCourses,
        setProfile,
        setBadges,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
