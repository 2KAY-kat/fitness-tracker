import * as SecureStore from "expo-secure-store";
import { API_BASE_URL } from "./config";

const ACCESS_KEY = "weightless.access_token";
const REFRESH_KEY = "weightless.refresh_token";

export type Account = {
  id: string;
  email: string | null;
  phone: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  created_at: string;
};

export type AuthTokens = {
  access_token: string;
  refresh_token: string;
  token_type: "Bearer";
  expires_in: number;
  user: Account;
};

export type Profile = {
  display_name: string;
  height_cm: number | null;
  preferred_unit: "kg" | "lb";
  created_at: string;
  updated_at: string;
};

export type WeightEntry = {
  id: string;
  weight_kg: number;
  measured_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type WeightList = {
  items: WeightEntry[];
  limit: number;
  offset: number;
  total: number;
};

async function saveTokens(tokens: AuthTokens) {
  await SecureStore.setItemAsync(ACCESS_KEY, tokens.access_token);
  await SecureStore.setItemAsync(REFRESH_KEY, tokens.refresh_token);
}

export async function clearTokens() {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
  if (!refreshToken) return null;
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!response.ok) {
      await clearTokens();
      return null;
    }
    const tokens = (await response.json()) as AuthTokens;
    await saveTokens(tokens);
    return tokens.access_token;
  } catch {
    return null;
  }
}

export async function authenticate(
  mode: "login" | "register",
  identifier: string,
  password: string,
): Promise<AuthTokens> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Authentication failed.");
  const tokens = body as AuthTokens;
  await saveTokens(tokens);
  return tokens;
}

export async function signOut() {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
  if (refreshToken) {
    try {
      await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch {
      // Local credentials are still cleared when offline.
    }
  }
  await clearTokens();
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let accessToken = await SecureStore.getItemAsync(ACCESS_KEY);
  const send = (token: string | null) => fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  let response = await send(accessToken);
  if (response.status === 401) {
    accessToken = await refreshAccessToken();
    if (accessToken) response = await send(accessToken);
  }
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) await clearTokens();
    throw new Error(body?.error ?? `Request failed (HTTP ${response.status}).`);
  }
  return body as T;
}

export async function getStoredAccessToken() {
  return SecureStore.getItemAsync(ACCESS_KEY);
}
