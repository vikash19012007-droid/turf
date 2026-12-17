"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { WaterCursor } from "./water-cursor";

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  role: "CUSTOMER" | "ADMIN";
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  logout: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [splashVisible, setSplashVisible] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  useEffect(() => {
    refreshUser();
    const timer = setTimeout(() => setSplashVisible(false), 650);
    return () => clearTimeout(timer);
  }, [refreshUser]);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>
        <AnimatePresence>
          {splashVisible && (
            <motion.div
              key="tz-splash"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070D09] text-white pointer-events-none"
            >
              <motion.div
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35 }}
                className="flex flex-col items-center gap-3"
              >
                <div className="h-14 w-14 rounded-2xl bg-[#A3E635] text-[#071109] flex items-center justify-center font-black text-2xl shadow-lg shadow-[#A3E635]/30">
                  TZ
                </div>
                <span className="text-xl font-extrabold tracking-tight">
                  Turf<span className="text-[#A3E635]">Zone</span>
                </span>
                <div className="h-1 w-24 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ x: "-100%" }}
                    animate={{ x: "100%" }}
                    transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
                    className="h-full w-1/2 bg-[#A3E635]"
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        {children}
        <WaterCursor />
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            className: "rounded-xl border border-[var(--border-subtle)]",
          }}
        />
      </AuthContext.Provider>
    </ThemeProvider>
  );
}
