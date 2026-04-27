import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { authApi } from "@/api/authApi";
import { api } from "@/api/api";
import { LoginDto, TokenDto } from "@/types/auth.types";

interface AuthContextValue {
  user: TokenDto | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (dto: LoginDto) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "hotel_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<TokenDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TokenDto;
        if (new Date(parsed.istice).getTime() > Date.now()) {
          setUser(parsed);
          api.setToken(parsed.token);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {}
    setLoading(false);
  }, []);

  const login = async (dto: LoginDto) => {
    const res = await authApi.login(dto);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(res));
    api.setToken(res.token);
    setUser(res);
  };

  const logout = () => {
    authApi.logout().catch(() => {});
    localStorage.removeItem(STORAGE_KEY);
    api.setToken(null);
    setUser(null);
  };

  const isAuthenticated = !!user && new Date(user.istice).getTime() > Date.now();

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
