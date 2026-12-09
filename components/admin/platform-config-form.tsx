"use client";

import { useState } from "react";
import { Sliders, CheckCircle2, AlertCircle } from "lucide-react";
import type { PlatformSettingsData } from "@/lib/platform-config";

export function PlatformConfigForm({ initialConfig }: { initialConfig: PlatformSettingsData }) {
    const [defaultCommissionPct, setDefaultCommissionPct] = useState(initialConfig.defaultCommissionPct);
    const [fixedFeePerTicket, setFixedFeePerTicket] = useState(initialConfig.fixedFeePerTicket);
    const [resalePriceCapPct, setResalePriceCapPct] = useState(initialConfig.resalePriceCapPct);
    const [holdLockMinutes, setHoldLockMinutes] = useState(initialConfig.holdLockMinutes);
    const [isSaving, setIsSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setStatusMessage(null);
        try {
            const res = await fetch("/api/admin/config", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ defaultCommissionPct, fixedFeePerTicket, resalePriceCapPct, holdLockMinutes }),
            });
            const data = await res.json();
            setStatusMessage(
                !res.ok || !data.success
                    ? { type: "error", text: data.error || "Failed to save rules." }
                    : { type: "success", text: "Middleware rules saved to PostgreSQL." }
            );
        } catch {
            setStatusMessage({ type: "error", text: "Network error while saving." });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <form onSubmit={handleSave} className="lg:col-span-1 p-6 rounded-3xl glass-panel border border-slate-800 space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Sliders className="h-5 w-5 text-purple-400" />
                <h3 className="font-bold text-white text-base">Global Fee Configuration</h3>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">Default Commission Take Rate (%)</label>
                    <div className="flex items-center gap-2">
                        <input type="number" value={defaultCommissionPct} onChange={(e) => setDefaultCommissionPct(parseFloat(e.target.value) || 0)} min={0} max={30} step={0.1} className="w-full px-3 py-2 bg-slate-900 rounded-xl border border-slate-800 text-xs font-mono text-white" />
                        <span className="text-xs text-slate-400 font-bold">%</span>
                    </div>
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">Fixed Fee per Ticket ($ USD)</label>
                    <div className="flex items-center gap-2">
                        <input type="number" value={fixedFeePerTicket} onChange={(e) => setFixedFeePerTicket(parseFloat(e.target.value) || 0)} min={0} max={50} step={0.01} className="w-full px-3 py-2 bg-slate-900 rounded-xl border border-slate-800 text-xs font-mono text-white" />
                        <span className="text-xs text-slate-400 font-bold">$</span>
                    </div>
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">Resale Anti-Scalping Price Cap</label>
                    <div className="flex items-center gap-2">
                        <input type="number" value={resalePriceCapPct} onChange={(e) => setResalePriceCapPct(parseInt(e.target.value, 10) || 100)} min={100} max={200} step={5} className="w-full px-3 py-2 bg-slate-900 rounded-xl border border-slate-800 text-xs font-mono text-white" />
                        <span className="text-xs text-slate-400 font-bold whitespace-nowrap">% of Face</span>
                    </div>
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">Redis Hold Lock TTL Timer</label>
                    <div className="flex items-center gap-2">
                        <input type="number" value={holdLockMinutes} onChange={(e) => setHoldLockMinutes(parseInt(e.target.value, 10) || 10)} min={2} max={30} className="w-full px-3 py-2 bg-slate-900 rounded-xl border border-slate-800 text-xs font-mono text-white" />
                        <span className="text-xs text-slate-400 font-bold">Minutes</span>
                    </div>
                </div>

                {statusMessage && (
                    <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${statusMessage.type === "success" ? "bg-emerald-950/60 border-emerald-800 text-emerald-300" : "bg-rose-950/60 border-rose-800 text-rose-300"}`}>
                        {statusMessage.type === "success" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                        <span>{statusMessage.text}</span>
                    </div>
                )}

                <button type="submit" disabled={isSaving} className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs">
                    {isSaving ? "Saving..." : "Save Middleware Rules"}
                </button>
            </div>
        </form>
    );
}
export default PlatformConfigForm;
