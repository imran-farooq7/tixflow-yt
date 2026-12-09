"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => { console.error("Application runtime error:", error); }, [error]);

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
            <div className="max-w-md w-full p-8 rounded-3xl glass-panel border border-rose-500/30 text-center space-y-5 shadow-2xl">
                <div className="h-14 w-14 rounded-2xl bg-rose-950/80 border border-rose-800 flex items-center justify-center mx-auto text-rose-400">
                    <AlertTriangle className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                    <h1 className="text-2xl font-black text-white">Something Went Wrong</h1>
                    <p className="text-xs text-slate-400">An unexpected error occurred. Please retry or return to the storefront.</p>
                    {error.digest && <p className="text-[10px] font-mono text-slate-500">Error Ref: {error.digest}</p>}
                </div>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button type="button" onClick={reset} className="flex-1 py-3 rounded-xl bg-purple-600 text-white font-bold text-xs flex items-center justify-center gap-2">
                        <RefreshCw className="h-4 w-4" /><span>Try Again</span>
                    </button>
                    <Link href="/" className="flex-1 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-semibold text-xs flex items-center justify-center gap-2">
                        <Home className="h-4 w-4" /><span>Home</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}
