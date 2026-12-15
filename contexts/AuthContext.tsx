'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface GuestUser {
  id: string;
  name: string;
  email: null;
  role: 'guest';
}

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: GuestUser | null;
  error?: string;
}

interface AuthContextValue {
  state: AuthState;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    user: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', {
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error(`Guest session could not be loaded (${response.status}).`);
      const result = await response.json() as { user?: GuestUser };
      if (!result.user?.id) throw new Error('The guest session response was invalid.');
      setState({ isAuthenticated: true, isLoading: false, user: result.user });
    }).catch(error => {
      if (controller.signal.aborted) return;
      console.error('Guest authentication initialization failed', error);
      setState({
        isAuthenticated: false,
        isLoading: false,
        user: null,
        error: error instanceof Error ? error.message : 'Guest authentication failed.',
      });
    });

    return () => controller.abort();
  }, []);

  const value = useMemo(() => ({ state }), [state]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}
