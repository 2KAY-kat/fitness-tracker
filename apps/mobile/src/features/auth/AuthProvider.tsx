import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiRequest, authenticate, clearTokens, getStoredAccessToken, signOut, type Account, type AuthTokens, type Profile } from "@/api/client";

type AuthContextValue = {
  account: Account | null;
  profile: Profile | null;
  loading: boolean;
  setSession: (tokens: AuthTokens) => void;
  reloadProfile: () => Promise<void>;
  updateProfile: (profile: Pick<Profile, "display_name" | "height_cm" | "preferred_unit">) => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const reloadProfile = useCallback(async () => {
    const value = await apiRequest<Profile>("/api/v1/profile");
    setProfile(value);
  }, []);

  const setSession = useCallback((tokens: AuthTokens) => {
    setAccount(tokens.user);
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const tokens = await authenticate("login", identifier, password);
    setAccount(tokens.user);
    const value = await apiRequest<Profile>("/api/v1/profile");
    setProfile(value);
  }, []);

  const register = useCallback(async (identifier: string, password: string) => {
    const tokens = await authenticate("register", identifier, password);
    setAccount(tokens.user);
    const value = await apiRequest<Profile>("/api/v1/profile");
    setProfile(value);
  }, []);

  const updateProfile = useCallback(async (value: Pick<Profile, "display_name" | "height_cm" | "preferred_unit">) => {
    const saved = await apiRequest<Profile>("/api/v1/profile", {
      method: "PUT",
      body: JSON.stringify(value),
    });
    setProfile(saved);
  }, []);

  const logout = useCallback(async () => {
    await signOut();
    setAccount(null);
    setProfile(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const token = await getStoredAccessToken();
        if (!token) return;
        const me = await apiRequest<Account>("/api/v1/me");
        if (!active) return;
        setAccount(me);
        const currentProfile = await apiRequest<Profile>("/api/v1/profile");
        if (active) setProfile(currentProfile);
      } catch {
        await clearTokens();
        if (active) {
          setAccount(null);
          setProfile(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    account, profile, loading, setSession, reloadProfile, updateProfile, login, register, logout,
  }), [account, profile, loading, setSession, reloadProfile, updateProfile, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
