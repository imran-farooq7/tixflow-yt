"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-context";
import { Ticket, Mail, Lock, User, Building, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";

export default function RegisterPage() {
    const router = useRouter();
    const { register, isLoading } = useAuth();
    const [role, setRole] = useState<"BUYER" | "ORGANIZER">("BUYER");
    const [name, setName] = useState("");
    const [orgName, setOrgName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [confirmationNotice, setConfirmationNotice] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const res = await register({
            email,
            password,
            name,
            role,
            orgName: role === "ORGANIZER" ? orgName : undefined,
        });

        if (!res.success) {
            setError(res.error || "Registration failed.");
            return;
        }

        if (res.requiresEmailConfirmation) {
            setConfirmationNotice(true);
            return;
        }

        router.refresh();
        if (role === "ORGANIZER") router.push("/organizer/dashboard");
        else router.push("/my-tickets");
    };

    return (
        <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md p-8 sm:p-10 rounded-3xl glass-panel border border-purple-500/30 shadow-2xl space-y-6">
                <div className="text-center space-y-2">
                    <Link href="/" className="inline-flex items-center gap-2 group mb-2">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                            <Ticket className="h-5 w-5 text-white transform -rotate-12" />
                        </div>
                        <span className="text-2xl font-black bg-gradient-to-r from-white via-slate-200 to-purple-300 bg-clip-text text-transparent">
                            TixFlow
                        </span>
                    </Link>
                    <h1 className="text-2xl font-extrabold text-white">Create Account</h1>
                    <p className="text-xs text-slate-400">Join the next-generation ticketing marketplace</p>
                </div>

                {confirmationNotice ? (
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                        <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
                        <h3 className="text-sm font-bold text-white">Check Your Email</h3>
                        <p className="text-xs text-slate-300">We sent a verification link to <span className="text-purple-300 font-mono">{email}</span>. Click it to activate your account.</p>
                        <Link href="/auth/login" className="inline-block text-xs text-purple-400 font-semibold underline">Back to Sign In</Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && (
                            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs text-rose-300">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Role Selector Pill */}
                        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-900 border border-slate-800">
                            <button
                                type="button"
                                onClick={() => setRole("BUYER")}
                                className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${role === "BUYER" ? "bg-purple-600 text-white" : "text-slate-400 hover:text-white"
                                    }`}
                            >
                                <User className="h-3.5 w-3.5" />
                                <span>Buyer / Fan</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole("ORGANIZER")}
                                className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${role === "ORGANIZER" ? "bg-purple-600 text-white" : "text-slate-400 hover:text-white"
                                    }`}
                            >
                                <Building className="h-3.5 w-3.5" />
                                <span>Event Organizer</span>
                            </button>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300">
                                {role === "ORGANIZER" ? "Contact Person Name" : "Full Name"}
                            </label>
                            <div className="relative">
                                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Alex Rivers"
                                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                                />
                            </div>
                        </div>

                        {role === "ORGANIZER" && (
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">Organization / Promoter Name</label>
                                <div className="relative">
                                    <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                    <input
                                        type="text"
                                        required
                                        value={orgName}
                                        onChange={(e) => setOrgName(e.target.value)}
                                        placeholder="Lumina Live Events Inc."
                                        className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="alex@example.com"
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
                            {isLoading ? <span>Registering...</span> : <><span>Create Account</span><ArrowRight className="h-4 w-4" /></>}
                        </button>
                    </form>
                )}

                <p className="text-center text-xs text-slate-400">
                    Already registered?{" "}
                    <Link href="/auth/login" className="text-purple-400 font-semibold hover:underline">
                        Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
}
