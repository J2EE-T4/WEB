import api from "./api";
import { createWebSocketConnection, disconnectWebSocket } from "./websocketService";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  displayName?: string;
}

/** Matches Spring Boot com.interacthub.dto.auth.AuthResponse */
export interface AuthResponse {
  userId: string;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  token: string;
  refreshToken?: string | null;
  role: string;
  tokenType: string;
  expiresIn: number;
}

export interface StoredAuth extends AuthResponse {
  accessToken: string;
  roles: string[];
  user: {
    id: string;
    username: string;
    displayName: string;
    email: string;
    avatarUrl?: string | null;
    role: string;
    roles: string[];
  };
}

export function normalizeAuth(data: AuthResponse): StoredAuth {
  const role = data.role || "USER";
  const roles = [role];
  return {
    ...data,
    accessToken: data.token,
    roles,
    user: {
      id: data.userId,
      username: data.username,
      displayName: data.displayName || data.username,
      email: data.email,
      avatarUrl: data.avatarUrl ?? null,
      role,
      roles,
    },
  };
}

export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem("auth");
    if (!raw) return null;
    return JSON.parse(raw) as StoredAuth;
  } catch {
    return null;
  }
}

export async function login(req: LoginRequest): Promise<AuthResponse> {
  const res = await api.post<AuthResponse>("/auth/login", req);
  return res.data;
}

export async function register(req: RegisterRequest): Promise<AuthResponse> {
  const res = await api.post<AuthResponse>("/auth/register", req);
  return res.data;
}

export async function saveAuth(data: AuthResponse): Promise<StoredAuth> {
  const normalized = normalizeAuth(data);
  localStorage.setItem("auth", JSON.stringify(normalized));
  api.defaults.headers.common["Authorization"] = `Bearer ${normalized.token}`;

  try {
    void createWebSocketConnection(normalized.token).catch(() => {
      console.error("Không thể kết nối WebSocket; phiên HTTP vẫn hoạt động.");
    });
  } catch (err) {
    console.error("Không thể kết nối WebSocket:", err);
  }
  return normalized;
}

export async function clearAuth(): Promise<void> {
  const current = getStoredAuth();
  try {
    if (current?.token) {
      await api.post("/auth/logout");
    }
  } catch {
    // Ignore logout API error during client cleanup
  } finally {
    localStorage.removeItem("auth");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("authUser");
    delete api.defaults.headers.common["Authorization"];
    await disconnectWebSocket();
  }
}

export default { login, register, saveAuth, clearAuth, getStoredAuth, normalizeAuth };
