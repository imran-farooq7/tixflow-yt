"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-context";
import { Ticket, Mail, Lock, ArrowRight, AlertCircle } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const { login, isLoading } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) return;

        setError(null);
        const res = await login(email, password);

        if (!res.success) {
            setError(res.error || "Login failed.");
            return;
        }

        router.refresh();
        const userRole = res.user?.role;
        if (userRole === "SUPER_ADMIN") router.push("/admin");
        else if (userRole === "ORGANIZER") router.push("/organizer/dashboard");
        else router.push("/my-tickets");
    };

    return (
        <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md p-8 sm:p-10 rounded-3xl glass-panel border border-purple-500/30 shadow-2xl space-y-6 relative overflow-hidden">
                <div className="text-center space-y-2">
                    <Link href="/" className="inline-flex items-center gap-2 group mb-2">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                            <Ticket className="h-5 w-5 text-white transform -rotate-12" />
                        </div>
                        <span className="text-2xl font-black bg-gradient-to-r from-white via-slate-200 to-purple-300 bg-clip-text text-transparent">
                            TixFlow
                        </span>
                    </Link>
                    <h1 className="text-2xl font-extrabold text-white">Welcome Back</h1>
                    <p className="text-xs text-slate-400">Sign in to manage your digital tickets and events</p>
                </div>

                {error && (
                    <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-xs text-rose-300">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full h-11 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-600/25 disabled:opacity-50"
                    >
                        {isLoading ? <span>Signing in...</span> : <><span>Sign In</span><ArrowRight className="h-4 w-4" /></>}
                    </button>
                </form>

                <p className="text-center text-xs text-slate-400">
                    Don&apos;t have an account?{" "}
                    <Link href="/auth/register" className="text-purple-400 font-semibold hover:underline">
                        Register now
                    </Link>
                </p>
            </div>
        </div>
    );
}
