"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-context";
import { ShieldAlert, Lock, ArrowRight, LogOut, ArrowLeft } from "lucide-react";

export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { currentUser, isLoggedIn, isAuthReady, isAuthenticatedAdmin, logout } = useAuth();

    if (!isAuthReady) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
            </div>
        );
    }

    if (!isLoggedIn || !isAuthenticatedAdmin) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 py-16">
                <div className="w-full max-w-md p-8 rounded-3xl glass-panel border border-rose-500/30 shadow-2xl space-y-6 text-center relative overflow-hidden">
                    <div className="h-16 w-16 rounded-2xl bg-rose-950/80 border border-rose-800/80 flex items-center justify-center mx-auto text-rose-400 shadow-xl">
                        <Lock className="h-8 w-8 stroke-[2.5]" />
                    </div>
                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-950/80 border border-rose-800 text-[11px] font-mono font-bold text-rose-300">
                            <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                            <span>403 Restricted Access</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Super Admin Required</h1>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                            {isLoggedIn
                                ? `Your account (${currentUser?.email}) does not have SUPER_ADMIN privileges.`
                                : "Please sign in with an authorized Super Admin account to access platform operations."}
                        </p>
                    </div>
                    <div className="space-y-3 pt-2">
                        {!isLoggedIn && (
                            <Link href="/auth/login" className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 text-white font-bold text-xs flex items-center justify-center gap-2">
                                <span>Sign In as Super Admin</span><ArrowRight className="h-4 w-4" />
                            </Link>
                        )}
                        <Link href="/" className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold text-xs flex items-center justify-center gap-1.5">
                            <ArrowLeft className="h-3.5 w-3.5" /><span>Back to Storefront</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
                <div className="p-3 rounded-2xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-purple-200 font-semibold">
                            Verified <strong className="text-white">SUPER_ADMIN</strong> ({currentUser?.email})
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={async () => { await logout(); router.push("/"); router.refresh(); }}
                        className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-rose-400 text-xs font-semibold flex items-center gap-1.5"
                    >
                        <LogOut className="h-3.5 w-3.5" /><span>Sign Out</span>
                    </button>
                </div>
            </div>
            {children}
        </div>
    );
}
export default AdminAuthGuard;
