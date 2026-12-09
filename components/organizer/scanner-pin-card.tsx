"use client";

import { useState } from "react";
import Link from "next/link";
import { Key, RefreshCw, Copy, Check } from "lucide-react";

export function ScannerPinCard({ eventId, initialPin }: { eventId: string; initialPin: string | null }) {
    const [pin, setPin] = useState<string | null>(initialPin);
    const [isRotating, setIsRotating] = useState(false);
    const [copied, setCopied] = useState(false);

    const formattedPin = pin ? (pin.length === 6 ? `${pin.slice(0, 3)}-${pin.slice(3)}` : pin) : "NOT SET";

    const handleRotatePin = async () => {
        setIsRotating(true);
        try {
            const res = await fetch(`/api/organizer/events/${eventId}/scanner-pin`, { method: "POST" });
            const data = await res.json();
            if (res.ok && data.success && data.pin) setPin(data.pin);
        } finally {
            setIsRotating(false);
        }
    };

    const handleCopy = async () => {
        if (!pin) return;
        try {
            await navigator.clipboard.writeText(pin);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch { }
    };

    return (
        <div className="p-6 rounded-2xl glass-panel border border-purple-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-purple-950 border border-purple-800 flex items-center justify-center text-purple-400">
                    <Key className="h-5 w-5" />
                </div>
                <div>
                    <h4 className="font-bold text-white text-sm">Gate Scanner Staff Access Code</h4>
                    <p className="text-xs text-slate-400">Provide this 6-digit PIN to entrance staff to authorize scanner devices</p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
                <button type="button" onClick={handleCopy} disabled={!pin} className="px-4 py-2 rounded-xl bg-slate-950 border border-purple-500/50 text-lg font-mono font-black text-purple-300 tracking-widest flex items-center gap-2">
                    <span>{formattedPin}</span>
                    {pin && (copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />)}
                </button>
                <button type="button" onClick={handleRotatePin} disabled={isRotating} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5">
                    <RefreshCw className={`h-3.5 w-3.5 text-purple-400 ${isRotating ? "animate-spin" : ""}`} />
                    <span>{pin ? "Rotate PIN" : "Generate PIN"}</span>
                </button>
                <Link href="/scanner" className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold">Open Scanner PWA</Link>
            </div>
        </div>
    );
}
export default ScannerPinCard;
