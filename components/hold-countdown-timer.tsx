"use client";

import { useEffect, useState } from "react";
import { Clock, AlertTriangle } from "lucide-react";

interface HoldCountdownTimerProps {
    expiresAt: number;
    onExpired?: () => void;
}

export function HoldCountdownTimer({ expiresAt, onExpired }: HoldCountdownTimerProps) {
    const [timeLeftMs, setTimeLeftMs] = useState<number>(Math.max(0, expiresAt - Date.now()));
    useEffect(() => {
        const interval = setInterval(() => {
            const Remaining = Math.max(0, expiresAt - Date.now())
            setTimeLeftMs(Remaining)
            if (Remaining <= 0) {
                clearInterval(interval)
                if (onExpired) onExpired()
            }
        }, 1000)
        return () => clearInterval(interval)
    }, [expiresAt, onExpired])
    const totalSeconds = Math.floor(timeLeftMs / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    const isExpiringSoon = totalSeconds <= 120

    if (totalSeconds <= 0) {
        return (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                <span>Your 10-minute hold has expired. Reserved tickets were released.</span>
            </div>
        );
    }

    return (
        <div
            className={`p-3 sm:p-4 rounded-xl border transition-all flex flex-col sm:flex-row items-center justify-between gap-3 ${isExpiringSoon ? "bg-amber-950/40 border-amber-500/60" : "bg-purple-950/30 border-purple-500/30"
                }`}
        >
            <div className="flex items-center gap-2.5">
                <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center ${isExpiringSoon ? "bg-amber-900/60 text-amber-300 animate-pulse" : "bg-purple-900/60 text-purple-300"
                        }`}
                >
                    <Clock className="h-4 w-4" />
                </div>
                <div>
                    <h4 className="font-bold text-white text-xs sm:text-sm">
                        {isExpiringSoon ? "Hold Expiring Soon!" : "Tickets Temporarily Held"}
                    </h4>
                    <p className="text-[11px] text-slate-400">Locked in Redis to prevent double booking during checkout</p>
                </div>
            </div>

            <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-mono">Time Remaining</span>
                <span className={`font-mono text-lg font-black ${isExpiringSoon ? "text-amber-400 animate-pulse" : "text-purple-300"}`}>
                    {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
                </span>
            </div>
        </div>
    );
}
export default HoldCountdownTimer;
