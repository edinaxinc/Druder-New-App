import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import type { AppUser } from "@shared/schema";

interface AuthContextType {
  currentUser: AppUser | null;
  isLoading: boolean;
  login: (user: AppUser) => void;
  logout: () => void;
  switchUser: (userId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_STORAGE_KEY = "routeapp_current_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      try {
        setCurrentUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = (user: AppUser) => {
    setCurrentUser(user);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  const switchUser = async (userId: string) => {
    try {
      const response = await fetch(`/api/app-users/${userId}`);
      if (response.ok) {
        const user = await response.json();
        login(user);
      }
    } catch (error) {
      console.error("Failed to switch user:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, login, logout, switchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
