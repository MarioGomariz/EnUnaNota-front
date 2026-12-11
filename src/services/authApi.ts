import { getHttpBackendUrl } from "./colyseus";

export interface AuthUser {
  id: number;
  username: string;
}

export interface SavedPlaylist {
  id: number;
  name: string;
  tracks: any[];
  created_at: string;
  updated_at: string;
}

const TOKEN_KEY = "enuna_auth_token";
const USER_KEY = "enuna_auth_user";

export function getAuthToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuth(token: string, user: AuthUser) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init.headers as any) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${getHttpBackendUrl()}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any).error || `Error ${res.status}`);
  }
  return data as T;
}

export async function register(username: string, password: string) {
  return api<{ token: string; user: AuthUser }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function login(username: string, password: string) {
  return api<{ token: string; user: AuthUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function fetchMe() {
  return api<{ user: AuthUser }>("/api/auth/me");
}

export async function listPlaylists() {
  return api<{ playlists: SavedPlaylist[] }>("/api/playlists");
}

export async function createPlaylist(name: string, tracks: any[]) {
  return api<{ playlist: SavedPlaylist }>("/api/playlists", {
    method: "POST",
    body: JSON.stringify({ name, tracks }),
  });
}

export async function updatePlaylist(id: number, name: string, tracks: any[]) {
  return api<{ playlist: SavedPlaylist }>(`/api/playlists/${id}`, {
    method: "PUT",
    body: JSON.stringify({ name, tracks }),
  });
}

export async function duplicatePlaylist(id: number) {
  return api<{ playlist: SavedPlaylist }>(`/api/playlists/${id}/duplicate`, { method: "POST" });
}

export async function deletePlaylist(id: number) {
  return api<{ ok: true }>(`/api/playlists/${id}`, { method: "DELETE" });
}
