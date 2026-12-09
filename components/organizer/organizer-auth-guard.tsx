"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-context";
import { Building2, ShieldAlert, ShieldCheck, ArrowRight, CheckCircle2, CreditCard, ArrowLeft, AlertCircle, Zap } from "lucide-react";

export function OrganizerAuthGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { currentUser, activeRole, isLoggedIn, isAuthReady, onboardAsOrganizer } = useAuth();
    const [orgName, setOrgName] = useState("");
    const [isOnboarding, setIsOnboarding] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showOnboardingForm, setShowOnboardingForm] = useState(false);

    if (!isAuthReady) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
            </div>
        );
    }

    const isVerifiedOrganizer = isLoggedIn && (activeRole === "ORGANIZER" || activeRole === "SUPER_ADMIN");
    if (isVerifiedOrganizer) return <>{children}</>;

    const handleStartOnboarding = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!orgName.trim()) return;
        setIsOnboarding(true);
        setError(null);
        const res = await onboardAsOrganizer(orgName.trim());
        setIsOnboarding(false);
        if (!res.success) return setError(res.error || "Could not complete onboarding.");
        router.refresh();
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 py-16">
            <div className="w-full max-w-lg p-8 sm:p-10 rounded-3xl glass-panel border border-purple-500/30 shadow-2xl space-y-6 text-center relative overflow-hidden">
                <div className="h-16 w-16 rounded-2xl bg-purple-950/80 border border-purple-800 flex items-center justify-center mx-auto text-purple-400 shadow-xl">
                    <Building2 className="h-8 w-8 stroke-[2]" />
                </div>

                <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono font-bold text-amber-300">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>Organizer Verification Required</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Host &amp; Publish Events</h1>
                    <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                        {isLoggedIn
                            ? "Standard attendee accounts must complete Organizer Onboarding to create events and manage gate check-in PINs."
                            : "Sign in or create an organizer account to publish events and manage attendees."}
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-left space-y-2.5 text-xs text-slate-300">
                    <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /><span>Automated split ticket payouts deposited to Stripe</span></div>
                    <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /><span>Real-time sales CRM &amp; Gate Scanner staff PINs</span></div>
                    <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /><span>Anti-scalp dynamic rotating QR codes</span></div>
                </div>

                {!isLoggedIn ? (
                    <div className="space-y-3 pt-2">
                        <Link href="/auth/register" className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 text-white font-bold text-xs flex items-center justify-center gap-2">
                            <Zap className="h-4 w-4" /><span>Register Organizer Account</span><ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link href="/auth/login" className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-purple-300 border border-purple-500/30 font-semibold text-xs flex items-center justify-center">
                            Already have an account? Sign In
                        </Link>
                    </div>
                ) : !showOnboardingForm ? (
                    <button
                        type="button"
                        onClick={() => setShowOnboardingForm(true)}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 text-white font-bold text-xs flex items-center justify-center gap-2"
                    >
                        <Zap className="h-4 w-4" /><span>Upgrade to Organizer Account</span><ArrowRight className="h-4 w-4" />
                    </button>
                ) : (
                    <form onSubmit={handleStartOnboarding} className="space-y-4 text-left">
                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Organization / Company Name *</label>
                            <input
                                type="text"
                                required
                                minLength={2}
                                autoFocus
                                value={orgName}
                                onChange={(e) => setOrgName(e.target.value)}
                                placeholder="e.g. Apex Music & Arts Collective"
                                className="w-full px-3.5 py-2.5 bg-slate-900 rounded-xl border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>
                        <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-500/20 text-[11px] text-purple-300 flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-purple-400 shrink-0" />
                            <span>Your account ({currentUser?.email}) will be upgraded to Organizer in PostgreSQL.</span>
                        </div>
                        {error && <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{error}</span></div>}
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setShowOnboardingForm(false)} className="flex-1 py-2.5 rounded-xl bg-slate-900 text-slate-400 font-semibold text-xs">Cancel</button>
                            <button type="submit" disabled={isOnboarding || !orgName.trim()} className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-1.5">
                                <ShieldCheck className="h-4 w-4" /><span>{isOnboarding ? "Activating..." : "Activate Organizer"}</span>
                            </button>
                        </div>
                    </form>
                )}

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                    <Link href="/" className="inline-flex items-center gap-1 hover:text-white"><ArrowLeft className="h-3 w-3" /><span>Return to Storefront</span></Link>
                    <span className="text-[11px] text-slate-500">Status: <strong className="text-slate-300">{activeRole || "GUEST"}</strong></span>
                </div>
            </div>
        </div>
    );
}
export default OrganizerAuthGuard;
