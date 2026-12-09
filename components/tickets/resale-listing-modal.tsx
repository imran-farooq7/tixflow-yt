"use client";

import { useState } from "react";
import { TicketData } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Repeat, ShieldCheck, CheckCircle2, X, AlertCircle } from "lucide-react";

interface ResaleListingModalProps {
    ticket: TicketData;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function ResaleListingModal({ ticket, isOpen, onClose, onSuccess }: ResaleListingModalProps) {
    const maxPrice = Number((ticket.pricePaid * 1.10).toFixed(2));
    const [resalePrice, setResalePrice] = useState<string>(ticket.pricePaid.toString());
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [listed, setListed] = useState(false);

    if (!isOpen) return null;

    const priceNum = parseFloat(resalePrice) || 0;
    const sellerFee = Number((priceNum * 0.05).toFixed(2));
    const netPayout = Number((priceNum - sellerFee).toFixed(2));
    const isOverCap = priceNum > maxPrice;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (priceNum <= 0) return setError("Please enter a valid price.");
        if (isOverCap) return setError(`Price cannot exceed ${formatCurrency(maxPrice)}.`);

        setIsSubmitting(true);
        setError(null);

        try {
            const res = await fetch("/api/resale/list", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ticketId: ticket.id, resalePrice: priceNum }),
            });

            const data = await res.json();
            if (!res.ok || !data.success) {
                setError(data.error || "Failed to list ticket for resale.");
                setIsSubmitting(false);
                return;
            }

            setListed(true);
            setTimeout(() => {
                onSuccess();
                onClose();
            }, 2000);
        } catch {
            setError("Network error occurred.");
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="relative w-full max-w-md p-6 rounded-3xl glass-panel border border-indigo-500/30 shadow-2xl space-y-5">
                <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                    <X className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                        <Repeat className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="font-bold text-white text-base">List Ticket for Resale</h3>
                        <p className="text-xs text-slate-400">{ticket.ticketTierName} • {ticket.eventTitle}</p>
                    </div>
                </div>

                {listed ? (
                    <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-800 text-center space-y-2">
                        <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
                        <h4 className="font-bold text-white text-sm">Listed on Verified Resale!</h4>
                        <p className="text-xs text-emerald-300">Your ticket is now live in the verified marketplace.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-800/40 text-[11px] text-purple-300 space-y-1">
                            <div className="flex items-center gap-1.5 font-bold">
                                <ShieldCheck className="h-3.5 w-3.5 text-purple-400" />
                                <span>Anti-Scalping Fair Price Cap</span>
                            </div>
                            <p>Resale prices are capped at <strong>110% of face value</strong> (Max: {formatCurrency(maxPrice)}).</p>
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Set Your Resale Price ($ USD)</label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-sm">$</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    max={maxPrice}
                                    value={resalePrice}
                                    onChange={(e) => setResalePrice(e.target.value)}
                                    className={`w-full pl-8 pr-4 py-2.5 bg-slate-900 rounded-xl border text-sm font-mono text-white focus:outline-none ${isOverCap ? "border-rose-500 text-rose-300" : "border-slate-800 focus:border-purple-500"
                                        }`}
                                />
                            </div>
                            {isOverCap && <span className="text-[11px] text-rose-400 block mt-1">Exceeds cap of {formatCurrency(maxPrice)}</span>}
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
                            <div className="flex justify-between text-slate-400"><span>Original Price Paid</span><span className="text-slate-200">{formatCurrency(ticket.pricePaid)}</span></div>
                            <div className="flex justify-between text-slate-400"><span>Resale Seller Fee (5%)</span><span className="text-slate-200">-{formatCurrency(sellerFee)}</span></div>
                            <div className="flex justify-between text-white font-bold pt-2 border-t border-slate-800"><span>Estimated Payout</span><span className="text-emerald-400 font-mono text-sm">{formatCurrency(netPayout)}</span></div>
                        </div>

                        {error && (
                            <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800 text-xs text-rose-300 flex items-center gap-1.5">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="flex gap-2 pt-2">
                            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-slate-900 text-slate-400 font-semibold text-xs">Cancel</button>
                            <button
                                type="submit"
                                disabled={isSubmitting || isOverCap || priceNum <= 0}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-xs disabled:opacity-50"
                            >
                                {isSubmitting ? "Listing..." : "Confirm Resale Listing"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
export default ResaleListingModal;
