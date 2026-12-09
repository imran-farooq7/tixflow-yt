"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Ticket, PlusCircle, QrCode, LayoutDashboard, Repeat, Search, ShieldCheck, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import { RoleSwitcher } from "@/components/role-switcher";
import { useAuth } from "@/components/auth-context";

export function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const { isLoggedIn, activeRole, logout } = useAuth();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMobileMenuOpen(false);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const navLinks = [
        { href: "/events", label: "Discover", fullLabel: "Discover Events", icon: Search },
        { href: "/resale", label: "Resale", fullLabel: "Verified Resale", icon: Repeat },
        { href: "/my-tickets", label: "My Tickets", fullLabel: "My Tickets", icon: Ticket },
        { href: "/scanner", label: "Scanner", fullLabel: "Gate Scanner", icon: QrCode },
        { href: "/organizer/dashboard", label: "Organizer", fullLabel: "Organizer Hub", icon: LayoutDashboard },
        ...(activeRole === "SUPER_ADMIN"
            ? [{ href: "/admin", label: "Admin", fullLabel: "Admin Console", icon: ShieldCheck }]
            : []),
    ];

    const isLinkActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

    return (
        <header className="sticky top-0 z-50 w-full glass-nav">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between gap-4 h-16">
                    <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                        <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:scale-105 transition-transform">
                            <Ticket className="h-5 w-5 text-white transform -rotate-12" />
                        </div>
                        <div className="flex flex-col justify-center">
                            <span className="text-lg font-bold leading-none bg-gradient-to-r from-white via-slate-200 to-purple-300 bg-clip-text text-transparent">
                                TixFlow
                            </span>
                            <span className="hidden sm:block text-[9px] leading-none text-purple-400 font-mono uppercase mt-1 font-semibold">
                                Middleware Marketplace
                            </span>
                        </div>
                    </Link>

                    <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
                        {navLinks.map((link) => {
                            const Icon = link.icon;
                            const isActive = isLinkActive(link.href);
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium border transition-all ${isActive
                                        ? "bg-purple-600/15 text-purple-300 border-purple-500/30"
                                        : "border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                                        }`}
                                >
                                    <Icon className="h-4 w-4 shrink-0" />
                                    <span>{link.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="hidden lg:flex items-center gap-2 shrink-0">
                        <Link
                            href="/organizer/events/create"
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-600/20"
                        >
                            <PlusCircle className="h-4 w-4 shrink-0" />
                            <span>Create Event</span>
                        </Link>

                        <div className="h-5 w-px bg-slate-800 mx-1" />

                        {!isLoggedIn ? (
                            <div className="flex items-center gap-1.5">
                                <Link href="/auth/login" className="inline-flex items-center h-9 px-3 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800">
                                    Sign In
                                </Link>
                                <Link href="/auth/register" className="inline-flex items-center h-9 px-3.5 rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20">
                                    Register
                                </Link>
                            </div>
                        ) : (
                            <RoleSwitcher />
                        )}
                    </div>

                    <div className="flex lg:hidden items-center gap-2">
                        <RoleSwitcher />
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                        >
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                {mobileMenuOpen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <nav className="lg:hidden py-3 border-t border-slate-800 space-y-1">
                        {navLinks.map((link) => {
                            const Icon = link.icon;
                            const isActive = isLinkActive(link.href);
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium border ${isActive ? "bg-purple-600/20 text-purple-300 border-purple-500/30" : "border-transparent text-slate-300 hover:bg-slate-800/80"
                                        }`}
                                >
                                    <Icon className="h-4 w-4 shrink-0" />
                                    <span>{link.fullLabel}</span>
                                </Link>
                            );
                        })}
                        {!isLoggedIn ? (
                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                                <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-center h-9 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200">
                                    Sign In
                                </Link>
                                <Link href="/auth/register" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-center h-9 rounded-lg bg-purple-950 border border-purple-800 text-xs text-purple-300">
                                    Register
                                </Link>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={async () => {
                                    setMobileMenuOpen(false);
                                    await logout();
                                    router.push("/");
                                }}
                                className="flex items-center justify-center gap-2 w-full h-9 rounded-lg bg-rose-950/60 border border-rose-800/60 text-xs text-rose-300"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                <span>Sign Out</span>
                            </button>
                        )}
                    </nav>
                )}
            </div>
        </header>
    );
}

export default Navbar;
