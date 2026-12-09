import Link from "next/link";
import { Ticket, Shield, Zap, RefreshCw, Lock } from "lucide-react";

export function Footer() {
    return (
        <footer className="border-t border-slate-800/80 bg-slate-950/90 backdrop-blur text-slate-400 text-sm">
            {/* 4 Architectural Pillars Banner */}
            <div className="border-b border-slate-800/60 py-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-purple-950/60 border border-purple-800/40 flex items-center justify-center text-purple-400">
                            <Lock className="h-5 w-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-200 text-xs">10-Min Hold Guarantee</h4>
                            <p className="text-xs text-slate-400">Zero double-booking flash sale lock</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-emerald-950/60 border border-emerald-800/40 flex items-center justify-center text-emerald-400">
                            <Shield className="h-5 w-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-200 text-xs">Anti-Scalp Dynamic QR</h4>
                            <p className="text-xs text-slate-400">Rotating TOTP anti-screenshot tech</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-indigo-950/60 border border-indigo-800/40 flex items-center justify-center text-indigo-400">
                            <RefreshCw className="h-5 w-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-200 text-xs">Verified Resale Cap</h4>
                            <p className="text-xs text-slate-400">Automatic void & re-issuance at max 110%</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-pink-950/60 border border-pink-800/40 flex items-center justify-center text-pink-400">
                            <Zap className="h-5 w-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-200 text-xs">Stripe Connect Payouts</h4>
                            <p className="text-xs text-slate-400">Automated split fee & direct bank route</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Footer Links */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
                    <div className="col-span-2 space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center">
                                <Ticket className="h-4 w-4 text-white" />
                            </div>
                            <span className="text-lg font-bold text-white tracking-tight">TixFlow</span>
                        </div>
                        <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                            The high-concurrency ticketing middleware marketplace. Engineered for flash-sale stability, cryptographic anti-scalping, and verified peer-to-peer ticket exchange.
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-purple-400 font-mono">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            All systems operational • Redis Lock Active
                        </div>
                    </div>

                    <div>
                        <h5 className="font-semibold text-slate-200 text-xs uppercase tracking-wider mb-3">Marketplace</h5>
                        <ul className="space-y-2 text-xs">
                            <li><Link href="/events" className="hover:text-purple-400 transition-colors">Browse Events</Link></li>
                            <li><Link href="/resale" className="hover:text-purple-400 transition-colors">Verified Resale</Link></li>
                            <li><Link href="/events" className="hover:text-purple-400 transition-colors">Concerts & Music</Link></li>
                            <li><Link href="/events" className="hover:text-purple-400 transition-colors">Tech Conferences</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h5 className="font-semibold text-slate-200 text-xs uppercase tracking-wider mb-3">Organizers</h5>
                        <ul className="space-y-2 text-xs">
                            <li><Link href="/organizer/events/create" className="hover:text-purple-400 transition-colors">Create Event</Link></li>
                            <li><Link href="/organizer/dashboard" className="hover:text-purple-400 transition-colors">Organizer Hub</Link></li>
                            <li><Link href="/scanner" className="hover:text-purple-400 transition-colors">Gate Scanner PWA</Link></li>
                            <li><Link href="/admin" className="hover:text-purple-400 transition-colors">Admin Console</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h5 className="font-semibold text-slate-200 text-xs uppercase tracking-wider mb-3">Developers & API</h5>
                        <ul className="space-y-2 text-xs">
                            <li><Link href="/api/v1/events" className="hover:text-purple-400 transition-colors">REST API</Link></li>
                            <li><Link href="/api/v1/webhooks" className="hover:text-purple-400 transition-colors">Webhooks</Link></li>
                            <li><Link href="/" className="hover:text-purple-400 transition-colors">PRD / Tech Spec</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-slate-800/60 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <p>© 2026 TixFlow Inc. Built with Next.js 16, React 19, and Prisma 7.</p>
                    <div className="flex items-center gap-4">
                        <span className="text-slate-400">Anti-Scalp Protected</span>
                        <span>•</span>
                        <span className="text-slate-400">Stripe Connect Ready</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
