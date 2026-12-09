"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-context";
import {
    User,
    Building,
    ShieldCheck,
    ChevronDown,
    Ticket,
    LayoutDashboard,
    LogOut,
} from "lucide-react";

export function RoleSwitcher() {
    const router = useRouter();
    const { currentUser, activeRole, isLoggedIn, logout } = useAuth();
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setIsOpen(false);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen]);

    if (!isLoggedIn || !currentUser) return null;

    const handleLogout = async () => {
        setIsOpen(false);
        await logout();
        router.push("/");
        router.refresh();
    };

    return (
        <div className="relative shrink-0">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="inline-flex items-center gap-2 h-9 px-2.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-purple-500/40 text-xs text-slate-200 transition-all shadow-sm"
            >
                <div className="h-6 w-6 shrink-0 rounded-md bg-purple-950 border border-purple-800/60 flex items-center justify-center text-purple-400">
                    {activeRole === "SUPER_ADMIN" ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                    ) : activeRole === "ORGANIZER" ? (
                        <Building className="h-3.5 w-3.5" />
                    ) : (
                        <User className="h-3.5 w-3.5" />
                    )}
                </div>
                <div className="text-left hidden sm:flex flex-col justify-center">
                    <span className="font-semibold text-white text-[11px] leading-none">
                        {currentUser.name.split(" ")[0]}
                    </span>
                    <span className="text-[9px] leading-none text-purple-400 font-mono uppercase font-bold mt-0.5">
                        {activeRole}
                    </span>
                </div>
                <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                    <div className="absolute right-0 mt-2 w-64 p-2 rounded-2xl glass-panel border border-purple-500/30 shadow-2xl z-50 space-y-1">
                        <div className="px-3 py-2 border-b border-slate-800">
                            <span className="text-[10px] text-purple-400 uppercase font-mono font-bold block">{activeRole}</span>
                            <p className="text-xs text-white font-semibold truncate mt-0.5">{currentUser.name}</p>
                            <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
                        </div>
                        <div className="space-y-1 pt-1">
                            <Link
                                href="/my-tickets"
                                onClick={() => setIsOpen(false)}
                                className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs text-slate-200 hover:bg-slate-800"
                            >
                                <Ticket className="h-3.5 w-3.5 text-purple-400" />
                                <span>My Smart Tickets</span>
                            </Link>
                            {(activeRole === "ORGANIZER" || activeRole === "SUPER_ADMIN") && (
                                <Link
                                    href="/organizer/dashboard"
                                    onClick={() => setIsOpen(false)}
                                    className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs text-slate-200 hover:bg-slate-800"
                                >
                                    <LayoutDashboard className="h-3.5 w-3.5 text-indigo-400" />
                                    <span>Organizer Hub</span>
                                </Link>
                            )}
                            {activeRole === "SUPER_ADMIN" && (
                                <Link
                                    href="/admin"
                                    onClick={() => setIsOpen(false)}
                                    className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs text-slate-200 hover:bg-slate-800"
                                >
                                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                                    <span>Super Admin Console</span>
                                </Link>
                            )}
                            <div className="pt-1 mt-1 border-t border-slate-800">
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs text-rose-400 hover:bg-rose-950/50 font-semibold"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    <span>Sign Out</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default RoleSwitcher;
