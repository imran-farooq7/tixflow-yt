"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { UserProfile, UserRole } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";

interface AuthContextType {
    currentUser: UserProfile | null;
    activeRole: UserRole | null;
    isLoggedIn: boolean;
    isAuthReady: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; user?: UserProfile | null; error?: string }>;
    register: (data: { email: string; password: string; name: string; role: "BUYER" | "ORGANIZER"; orgName?: string }) => Promise<{ success: boolean; requiresEmailConfirmation?: boolean; error?: string }>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<UserProfile | null>;
    onboardAsOrganizer: (orgName: string) => Promise<{
        success: boolean;
        error?: string | undefined;
    }>;
    isAuthenticatedAdmin: boolean;

}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isAuthReady, setIsAuthReady] = useState(false);

    const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
        try {
            const res = await fetch("/api/auth/me", { cache: "no-store" });
            if (!res.ok) {
                setCurrentUser(null);
                return null;
            }
            const data = await res.json();
            if (data.authenticated && data.user) {
                setCurrentUser(data.user);
                return data.user as UserProfile;
            }
            setCurrentUser(null);
            return null;
        } catch {
            setCurrentUser(null);
            return null;
        } finally {
            setIsAuthReady(true);
        }
    }, []);

    useEffect(() => {
        refreshUser();
        const { data: { subscription } } = createClient().auth.onAuthStateChange(async (event) => {
            if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
                await refreshUser();
            } else if (event === "SIGNED_OUT") {
                setCurrentUser(null);
            }
        });
        return () => subscription.unsubscribe();
    }, [refreshUser]);

    const login = async (email: string, password: string) => {
        setIsLoading(true);
        try {
            const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
            if (error) return { success: false, error: error.message };
            const user = await refreshUser();
            return { success: true, user };
        } catch {
            return { success: false, error: "Authentication failed." };
        } finally {
            setIsLoading(false);
            setIsAuthReady(true)

        }
    };

    const register = async ({
        email,
        password,
        name,
        role,
        orgName,
    }: {
        email: string;
        password: string;
        name: string;
        role: "BUYER" | "ORGANIZER";
        orgName?: string;
    }) => {
        setIsLoading(true);
        try {
            const displayName = role === "ORGANIZER" && orgName?.trim() ? orgName.trim() : name.trim();
            const { data, error } = await createClient().auth.signUp({
                email: email.trim(),
                password,
                options: {
                    data: { name: displayName, role, orgName: role === "ORGANIZER" ? displayName : undefined },
                },
            });

            if (error) return { success: false, error: error.message };
            if (!data.session) return { success: true, requiresEmailConfirmation: true };

            await fetch("/api/auth/sync-user", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: displayName, role, orgName }),
            });

            await refreshUser();
            return { success: true, requiresEmailConfirmation: false };
        } catch {
            return { success: false, error: "Registration failed." };
        } finally {
            setIsLoading(false);
        }
    };
    const onboardAsOrganizer = async (orgName: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const res = await fetch("/api/auth/onboard-organizer", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orgName }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) return { success: false, error: data.error || "Onboarding failed." };
            if (data.user) setCurrentUser(data.user);
            else await refreshUser();
            return { success: true };
        } catch {
            return { success: false, error: "Network error during onboarding." };
        }
    };
    const logout = async () => {
        await createClient().auth.signOut();
        setCurrentUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                currentUser,
                activeRole: currentUser?.role ?? null,
                isLoggedIn: !!currentUser,
                isLoading,
                login,
                register,
                logout,
                refreshUser,
                isAuthReady,
                onboardAsOrganizer,
                isAuthenticatedAdmin: currentUser?.role === "SUPER_ADMIN",

            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within an AuthProvider");
    return context;
}
