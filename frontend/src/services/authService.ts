import api from "@/services/api";
import { type LoginDto } from "@/types/dtos/auth.dto";

export interface AuthUser {
  token: string;
  expiresAt: string;
  receptionistId?: number;
  firstName: string;
  lastName: string;
  username: string;
  role: string;
}

export const loginApi = async (Username: string, Password: string): Promise<AuthUser> => {
  const loginData: LoginDto = { username: Username, password: Password };
  const response = await api.post<AuthUser>("/Auth/login", loginData);
  return response.data;
};

export const logoutApi = async (): Promise<void> => {
  await api.post("/Auth/logout");
};

export const getStoredUser = (): AuthUser | null => {
  const userFromStorage = localStorage.getItem("user");
  if (!userFromStorage) return null;
  try {
    return JSON.parse(userFromStorage) as AuthUser;
  } catch {
    return null;
  }
};

export const getStoredToken = (): string | null => {
  return localStorage.getItem("token");
};

export const isTokenValid = (): boolean => {
  const token = getStoredToken();
  if (!token) return false;
  try {
    // JWT uses base64url - convert to standard base64 before atob
    const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "=")));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

export const isAdmin = (): boolean => getStoredUser()?.role === "Admin";

export const setStoredSession = (user: AuthUser): void => {
  localStorage.setItem("token", user.token);
  localStorage.setItem("user", JSON.stringify(user));
  api.defaults.headers.common["Authorization"] = `Bearer ${user.token}`;
};

export const clearStoredSession = (): void => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  delete (api.defaults.headers.common as any)["Authorization"];
};
