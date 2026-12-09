import Link from "next/link";
import { Ticket, ArrowRight, Search } from "lucide-react";

export default function NotFound() {
    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
            <div className="max-w-md w-full p-8 sm:p-10 rounded-3xl glass-panel border border-purple-500/30 text-center space-y-6 shadow-2xl">
                <div className="h-16 w-16 rounded-2xl bg-purple-950/80 border border-purple-800 flex items-center justify-center mx-auto text-purple-400">
                    <Ticket className="h-8 w-8 -rotate-12" />
                </div>
                <div className="space-y-2">
                    <span className="text-xs font-mono font-bold text-purple-400 uppercase tracking-widest">404 • Page Not Found</span>
                    <h1 className="text-3xl font-black text-white tracking-tight">Stage Not Found</h1>
                    <p className="text-xs sm:text-sm text-slate-400">The event or page you&apos;re looking for may have moved or ended.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <Link href="/events" className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-2">
                        <Search className="h-4 w-4" /><span>Discover Events</span>
                    </Link>
                    <Link href="/" className="flex-1 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-semibold text-xs flex items-center justify-center gap-2">
                        <span>Go Home</span><ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            </div>
        </div>
    );
}
