import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { authApi, tokenStorage } from "@/lib/api";

interface User {
  id: number;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loadToken: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (username: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authApi.login(username, password);
      await tokenStorage.set(response.token);
      setUser(response.user as User);
      setToken(response.token);
      setIsAuthenticated(true);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authApi.register(username, password);
      await tokenStorage.set(response.token);
      setUser(response.user as User);
      setToken(response.token);
      setIsAuthenticated(true);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await tokenStorage.remove();
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    setError(null);
  }, []);

  const loadToken = useCallback(async () => {
    try {
      const storedToken = await tokenStorage.get();
      if (storedToken) {
        setToken(storedToken);
        setIsAuthenticated(true);
        try {
          const userData = await authApi.me();
          setUser(userData as User);
        } catch (error) {
          const msg = (error instanceof Error ? error.message : "").toLowerCase();
          if (msg.includes("invalid") || msg.includes("unauthorized") || msg.includes("expired")) {
            await logout();
          }
        }
      }
    } catch (e) {
      console.error("Failed to load token", e);
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    loadToken();
  }, [loadToken]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      isLoading,
      error,
      login,
      register,
      logout,
      loadToken,
      clearError,
    }),
    [user, token, isAuthenticated, isLoading, error, login, register, logout, loadToken, clearError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
