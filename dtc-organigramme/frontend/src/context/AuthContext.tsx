import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { authApi, ApiError, getToken, setToken } from '../services/api';

interface AuthContextValue {
  isAdmin: boolean;
  login: (motDePasse: string) => Promise<{ ok: true } | { ok: false; erreur: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function tokenEncoreValide(token: string | null): boolean {
  if (!token) return false;
  const [payload] = token.split('.');
  const expiresAt = Number(payload);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(() => tokenEncoreValide(getToken()));

  useEffect(() => {
    if (!isAdmin) return;
    const interval = setInterval(() => {
      if (!tokenEncoreValide(getToken())) setIsAdmin(false);
    }, 30_000);
    return () => clearInterval(interval);
  }, [isAdmin]);

  async function login(motDePasse: string) {
    try {
      const { token } = await authApi.login(motDePasse);
      setToken(token);
      setIsAdmin(true);
      return { ok: true } as const;
    } catch (err) {
      return { ok: false, erreur: err instanceof ApiError ? err.message : 'Connexion impossible.' } as const;
    }
  }

  function logout() {
    setToken(null);
    setIsAdmin(false);
  }

  return <AuthContext.Provider value={{ isAdmin, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé à l’intérieur de <AuthProvider>.');
  return ctx;
}
