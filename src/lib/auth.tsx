"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getTokens, setTokens, type Tokens } from "./api";
import type { Role, User } from "./types";

interface AuthState {
  user: User | null;
  /** True until we know whether someone is logged in. */
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  loginWithTokens: (tokens: Tokens) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User) => void;
  role: Role | null;
  isCandidate: boolean;
  isRecruiter: boolean;
  isAdmin: boolean;
  /** Recruiter or admin: manages companies, jobs and applications. */
  isStaff: boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!getTokens()) {
      setUserState(null);
      return;
    }
    try {
      setUserState(await api<User>("/user/me/"));
    } catch {
      setTokens(null);
      setUserState(null);
    }
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
    // Another tab logged out, or the refresh token expired.
    const onTokens = () => {
      if (!getTokens()) setUserState(null);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "ats.tokens") refreshUser();
    };
    window.addEventListener("ats:tokens", onTokens);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("ats:tokens", onTokens);
      window.removeEventListener("storage", onStorage);
    };
  }, [refreshUser]);

  const loginWithTokens = useCallback(async (tokens: Tokens) => {
    setTokens(tokens);
    const me = await api<User>("/user/me/");
    setUserState(me);
    return me;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await api<Tokens>("/token/", {
        method: "POST",
        body: { email, password },
        anonymous: true,
      });
      return loginWithTokens(tokens);
    },
    [loginWithTokens],
  );

  const logout = useCallback(async () => {
    const tokens = getTokens();
    if (tokens?.refresh) {
      try {
        await api("/token/blacklist/", { method: "POST", body: { refresh: tokens.refresh } });
      } catch {
        /* already expired: nothing to revoke */
      }
    }
    setTokens(null);
    setUserState(null);
  }, []);

  const value = useMemo<AuthState>(() => {
    const role = user?.user_type ?? null;
    return {
      user,
      loading,
      login,
      loginWithTokens,
      logout,
      refreshUser,
      setUser: setUserState,
      role,
      isCandidate: role === "CANDIDATE",
      isRecruiter: role === "RECRUITER",
      isAdmin: role === "ADMIN",
      isStaff: role === "RECRUITER" || role === "ADMIN",
    };
  }, [user, loading, login, loginWithTokens, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
