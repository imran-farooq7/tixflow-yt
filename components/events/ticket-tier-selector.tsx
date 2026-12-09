"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TicketTierData } from "@/lib/types";
import { formatCurrency, calculatePricing } from "@/lib/utils";
import { Ticket, ShieldCheck, Plus, Minus, ArrowRight, AlertCircle, Sparkles } from "lucide-react";

interface TicketTierSelectorProps {
    eventId: string;
    eventTitle: string;
    tiers: TicketTierData[];
    platformFeePercent: number;
    platformFeeFixed: number;
}

export function TicketTierSelector({
    eventId,
    eventTitle,
    tiers,
    platformFeePercent,
    platformFeeFixed,
}: TicketTierSelectorProps) {
    const router = useRouter();
    const [quantities, setQuantities] = useState<Record<string, number>>({});
    const [isReserving, setIsReserving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const handleQuantityChange = (tiedId: string, maxAllowed: number, delta: number) => {
        setQuantities((prev) => {
            const current = prev[tiedId] || 0
            const next = Math.max(0, Math.min(maxAllowed, current + delta))
            return { ...prev, [tiedId]: next }
        })

    }
    const selectedItems = tiers.filter((tier) => (quantities[tier.id] || 0) > 0).map((tier) => ({
        tierId: tier.id,
        tierName: tier.name,
        price: tier.price,
        quantity: (quantities[tier.id])
    }))
    const pricing = calculatePricing(selectedItems.map((i) => ({ price: i.price, quantity: i.quantity })), platformFeePercent, platformFeeFixed)
    const handleReserveTickets = async () => {
        if (pricing.totalTickets === 0) {
            setErrorMessage("Please select at least one ticket.")
            return
        }
        setErrorMessage(null)
        setIsReserving(true)

        try {
            const res = await fetch("/api/checkout/reserve", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    eventId,
                    items: selectedItems,
                    feeFixed: platformFeeFixed,
                    feePercent: platformFeePercent

                })
            })
            const data = await res.json()
            if (!res.ok) {
                setErrorMessage(data?.error || "Failed to reserve tickets")
                setIsReserving(false)
                return
            }
            router.push(`/checkout?token=${data.hold.reservationToken}`)


        } catch (error) {
            console.error(error)
            setErrorMessage("Something went wrong. Please try again.")
            setIsReserving(false)
        }

    }

    return (
        <div className="space-y-6">
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-2">
                        <Ticket className="h-5 w-5 text-purple-400" />
                        <h3 className="font-bold text-white text-base">Select Ticket Tiers</h3>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2.5 py-1 rounded-full">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Anti-Scalp Protected</span>
                    </div>
                </div>

                {errorMessage && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs text-rose-300">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                )}

                {/* Tier List */}
                <div className="space-y-3">
                    {tiers.map((tier) => {
                        const qty = quantities[tier.id] || 0;
                        const isSoldOut = tier.availableCapacity <= 0;

                        return (
                            <div
                                key={tier.id}
                                className={`p-4 rounded-xl border transition-all ${qty > 0
                                    ? "bg-purple-950/20 border-purple-500/40 shadow-sm"
                                    : "bg-slate-900/60 border-slate-800"
                                    } ${isSoldOut ? "opacity-50" : ""}`}
                            >
                                <div className="flex items-start justify-between gap-3 mb-2">
                                    <div>
                                        <h4 className="font-bold text-sm text-white">{tier.name}</h4>
                                        {tier.description && (
                                            <p className="text-xs text-slate-400 mt-0.5">{tier.description}</p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <span className="font-extrabold text-base text-white">
                                            {formatCurrency(tier.price)}
                                        </span>
                                        <span className="text-[10px] text-slate-500 block">
                                            {isSoldOut ? "Sold Out" : `${tier.availableCapacity} remaining`}
                                        </span>
                                    </div>
                                </div>

                                {/* Counter buttons */}
                                {!isSoldOut && (
                                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                                        <span className="text-[11px] text-slate-400">Max {tier.maxPerOrder} per order</span>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={qty <= 0}
                                                onClick={() => handleQuantityChange(tier.id, -1, tier.maxPerOrder)}
                                                className="h-7 w-7 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 flex items-center justify-center text-white"
                                            >
                                                <Minus className="h-3 w-3" />
                                            </button>
                                            <span className="w-6 text-center text-xs font-bold text-white font-mono">
                                                {qty}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={qty >= Math.min(tier.maxPerOrder, tier.availableCapacity)}
                                                onClick={() => handleQuantityChange(tier.id, 1, Math.min(tier.maxPerOrder, tier.availableCapacity))}
                                                className="h-7 w-7 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 flex items-center justify-center text-white"
                                            >
                                                <Plus className="h-3 w-3" />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Dynamic Transparent Price Calculation */}
                {pricing.totalTickets > 0 && (
                    <div className="pt-4 border-t border-slate-800 space-y-2 text-xs">
                        <div className="flex justify-between text-slate-400">
                            <span>Subtotal ({pricing.totalTickets} {pricing.totalTickets === 1 ? "ticket" : "tickets"})</span>
                            <span className="text-slate-200">{formatCurrency(pricing.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                            <span>Platform Service Fee (5% + $0.99)</span>
                            <span className="text-slate-200">{formatCurrency(pricing.serviceFee)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                            <span>Stripe Card Processing Fee (2.9% + $0.30)</span>
                            <span className="text-slate-200">{formatCurrency(pricing.processingFee)}</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800">
                            <span>Total Estimated Amount</span>
                            <span className="text-purple-300 font-mono">{formatCurrency(pricing.totalAmount)}</span>
                        </div>
                    </div>
                )}

                {/* Reserve CTA */}
                <button
                    type="button"
                    onClick={handleReserveTickets}
                    disabled={pricing.totalTickets === 0 || isReserving}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xl shadow-purple-600/30 transition-all hover:scale-[1.01]"
                >
                    {isReserving ? (
                        <span>Securing 10-Min Hold Lock...</span>
                    ) : (
                        <>
                            <Sparkles className="h-4 w-4" />
                            <span>
                                {pricing.totalTickets > 0
                                    ? `Hold ${pricing.totalTickets} ${pricing.totalTickets === 1 ? "Ticket" : "Tickets"} & Checkout`
                                    : "Select Tickets to Continue"}
                            </span>
                            <ArrowRight className="h-4 w-4" />
                        </>
                    )}
                </button>

                <p className="text-[11px] text-slate-500 text-center">
                    ⚡ 10-minute hold lock is initiated via Redis upon checkout transition.
                </p>
            </div>
        </div>
    );
}

export default TicketTierSelector;
