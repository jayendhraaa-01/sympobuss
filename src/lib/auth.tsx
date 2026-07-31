import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Profile, Role } from './types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

interface AuthState {
  session: string | null;
  profile: Profile | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error?: string; redirect?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchProfile(token: string | null): Promise<Profile | null> {
  if (!token) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      localStorage.removeItem('symobus_token');
      localStorage.removeItem('symobus_profile');
      return null;
    }

    const data = await response.json();
    return data.profile as Profile;
  } catch {
    localStorage.removeItem('symobus_token');
    localStorage.removeItem('symobus_profile');
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    profile: null,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;
    const token = localStorage.getItem('symobus_token');

    (async () => {
      const profile = await fetchProfile(token);
      if (!mounted) return;
      setState({ session: token, profile, loading: false });
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        return { error: data.error || data.message || 'Something went wrong. Please try again.' };
      }

      const profile = data.profile as Profile;
      const token = String(data.token);
      localStorage.setItem('symobus_token', token);
      localStorage.setItem('symobus_profile', JSON.stringify(profile));
      setState({ session: token, profile, loading: false });
      return { redirect: String(data.redirect || '') };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Something went wrong. Please try again.' };
    }
  };

  const signOut = async () => {
    localStorage.removeItem('symobus_token');
    localStorage.removeItem('symobus_profile');
    setState({ session: null, profile: null, loading: false });
  };

  const refreshProfile = async () => {
    const profile = await fetchProfile(state.session);
    setState((prev) => ({ ...prev, profile }));
  };

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function homeForRole(role: Role): string {
  switch (role) {
    case 'super_admin':
      return '/super-admin/dashboard';
    case 'college_admin':
      return '/college-admin/dashboard';
    case 'transport_admin':
      return '/transport-admin/dashboard';
    default:
      return '/';
  }
}
