"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "BRAND" | "CREATOR" | "ADMIN";
  phone?: string | null;
  city?: string | null;
  avatarUrl?: string | null;
  companyName?: string | null;
  isVerified: boolean;
  walletBalance: number;
  escrowBalance: number;
  bankName?: string | null;
  rib?: string | null;
  creatorProfile?: {
    id: string;
    handle: string;
    bioAr: string;
    bioFr: string;
    niche: string;
    creatorType: string;
    followersCount: number;
    engagementRate: number;
    instagramUrl?: string | null;
    tiktokUrl?: string | null;
    youtubeUrl?: string | null;
    portfolioJson?: string;
    startingPrice: number;
    rating: number;
    reviewsCount: number;
    completedOrders: number;
    featured?: boolean;
    isFoundingCreator?: boolean;
    packages: Array<{
      id: string;
      titleAr: string;
      titleFr: string;
      descriptionAr: string;
      descriptionFr: string;
      platform: string;
      deliveryDays: number;
      revisions: number;
      price: number;
    }>;
  } | null;
}

interface AuthContextType {
  user: AuthUser | null;
  settings: Record<string, string>;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  settings: {},
  loading: true,
  refreshUser: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setSettings(data.settings || {});
      }
    } catch (err) {
      console.error("Failed to fetch user", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider value={{ user, settings, loading, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
