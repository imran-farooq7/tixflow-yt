"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { TicketData } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { useAuth } from "@/components/auth-context";
import { DynamicQRCode } from "./dynamic-qr-code";
import { TransferTicketModal } from "./transfer-ticket-modal";
import { ResaleListingModal } from "./resale-listing-modal";
import { Ticket, Calendar, MapPin, QrCode, Send, Repeat, RefreshCw } from "lucide-react";

export function MyTicketsView({ initialTickets }: { initialTickets: TicketData[] }) {
    const { currentUser, isLoggedIn, isAuthReady } = useAuth();
    const [tickets, setTickets] = useState<TicketData[]>(initialTickets);
    const [isLoadingTickets, setIsLoadingTickets] = useState<boolean>(initialTickets.length === 0);
    const [selectedTicketForQR, setSelectedTicketForQR] = useState<TicketData | null>(
        initialTickets.find((t) => t.status === "ACTIVE") || initialTickets[0] || null
    );
    const [ticketToTransfer, setTicketToTransfer] = useState<TicketData | null>(null);
    const [ticketToResell, setTicketToResell] = useState<TicketData | null>(null);

    useEffect(() => {
        if (!isAuthReady) return;
        if (!isLoggedIn) {
            setTickets([]);
            setSelectedTicketForQR(null);
            setIsLoadingTickets(false);
            return;
        }

        let isMounted = true;
        async function loadUserTickets() {
            try {
                const res = await fetch("/api/tickets/my", { cache: "no-store" });
                const data = await res.json();
                if (isMounted && data.success && Array.isArray(data.tickets)) {
                    setTickets(data.tickets);
                    setSelectedTicketForQR((prev) => {
                        if (prev && data.tickets.some((t: TicketData) => t.id === prev.id)) {
                            return data.tickets.find((t: TicketData) => t.id === prev.id) || null;
                        }
                        return data.tickets.find((t: TicketData) => t.status === "ACTIVE") || data.tickets[0] || null;
                    });
                }
            } catch (err) {
                console.error("Failed to sync tickets:", err);
            } finally {
                if (isMounted) setIsLoadingTickets(false);
            }
        }
        loadUserTickets();
        return () => { isMounted = false; };
    }, [currentUser?.id, isLoggedIn, isAuthReady]);

    const activeTickets = tickets.filter((t) => t.status === "ACTIVE");
    const otherTickets = tickets.filter((t) => t.status !== "ACTIVE");

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <div className="flex items-center gap-2 text-purple-400 text-xs font-mono font-semibold uppercase tracking-wider">
                        <Ticket className="h-4 w-4" />
                        Digital Wallet
                    </div>
                    <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">My Smart Tickets</h1>
                </div>
                <Link href="/events" className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold">
                    Find More Events
                </Link>
            </div>

            {isLoadingTickets || !isAuthReady ? (
                <div className="p-12 text-center rounded-3xl glass-panel border border-slate-800 space-y-4">
                    <RefreshCw className="h-10 w-10 text-purple-400 mx-auto animate-spin" />
                    <h3 className="text-lg font-bold text-white">Loading Your Smart Tickets...</h3>
                </div>
            ) : !isLoggedIn ? (
                <div className="p-12 text-center rounded-3xl glass-panel border border-purple-500/30 space-y-4">
                    <Ticket className="h-12 w-12 text-purple-400 mx-auto" />
                    <h3 className="text-xl font-bold text-white">Sign In to View Your Digital Wallet</h3>
                    <p className="text-sm text-slate-400 max-w-sm mx-auto">Sign in to access, transfer, or resell your passes.</p>
                    <div className="flex justify-center gap-3 pt-2">
                        <Link href="/auth/login" className="px-6 py-3 rounded-xl bg-purple-600 text-white font-bold text-xs">Sign In</Link>
                        <Link href="/auth/register" className="px-6 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-bold text-xs">Create Account</Link>
                    </div>
                </div>
            ) : tickets.length === 0 ? (
                <div className="p-12 text-center rounded-3xl glass-panel border border-slate-800 space-y-4">
                    <Ticket className="h-12 w-12 text-slate-600 mx-auto" />
                    <h3 className="text-xl font-bold text-white">No Tickets in Wallet</h3>
                    <Link href="/events" className="inline-block px-6 py-3 rounded-xl bg-purple-600 text-white font-bold text-xs">Explore Events</Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-7 space-y-4">
                        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Active Tickets ({activeTickets.length})</h2>
                        {activeTickets.map((ticket) => {
                            const isSelected = selectedTicketForQR?.id === ticket.id;
                            const dateTime = formatDateTime(ticket.startDateTime);
                            return (
                                <div
                                    key={ticket.id}
                                    onClick={() => setSelectedTicketForQR(ticket)}
                                    className={`p-5 rounded-2xl glass-panel border transition-all cursor-pointer ${isSelected ? "border-purple-500 shadow-xl bg-slate-900/90" : "border-slate-800 hover:border-slate-700 bg-slate-950/60"
                                        }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-start gap-4">
                                            <div className="relative h-16 w-16 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700">
                                                <Image src={ticket.eventBannerUrl} alt={ticket.eventTitle} fill sizes="64px" className="object-cover" />
                                            </div>
                                            <div className="space-y-1">
                                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950/80 text-purple-300 border border-purple-800/40">
                                                    {ticket.ticketTierName}
                                                </span>
                                                <h3 className="font-bold text-white text-base leading-tight">{ticket.eventTitle}</h3>
                                                <div className="flex items-center gap-3 text-xs text-slate-400">
                                                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-purple-400" />{dateTime.date}</span>
                                                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-purple-400" />{ticket.city}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setSelectedTicketForQR(ticket); }}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${isSelected ? "bg-purple-600 text-white" : "bg-slate-800 text-slate-300"
                                                    }`}
                                            >
                                                <QrCode className="h-3.5 w-3.5" />
                                                <span>{isSelected ? "Viewing QR" : "Show QR"}</span>
                                            </button>

                                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                <button type="button" onClick={() => setTicketToTransfer(ticket)} title="Transfer" className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-purple-300">
                                                    <Send className="h-3.5 w-3.5" />
                                                </button>
                                                <button type="button" onClick={() => setTicketToResell(ticket)} title="Resell" className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-indigo-300">
                                                    <Repeat className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {otherTickets.length > 0 && (
                            <div className="pt-6 space-y-3">
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Past / Transferred Tickets</h3>
                                {otherTickets.map((ticket) => (
                                    <div key={ticket.id} className="p-4 rounded-xl bg-slate-950/40 border border-slate-900 opacity-60 flex justify-between items-center text-xs">
                                        <div>
                                            <span className="font-bold text-slate-300">{ticket.eventTitle}</span>
                                            <span className="text-slate-500 block">{ticket.ticketTierName} • {ticket.ticketNumber}</span>
                                        </div>
                                        <span className="px-2 py-1 rounded bg-slate-800 text-slate-400 font-mono text-[10px]">{ticket.status}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-5">
                        {selectedTicketForQR ? (
                            <div className="sticky top-24 space-y-4">
                                <DynamicQRCode ticketId={selectedTicketForQR.id} ticketNumber={selectedTicketForQR.ticketNumber} attendeeName={selectedTicketForQR.attendeeName} />
                                <div className="p-4 rounded-2xl glass-panel border border-slate-800 flex gap-2">
                                    <button onClick={() => setTicketToTransfer(selectedTicketForQR)} className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-800">
                                        <Send className="h-3.5 w-3.5 text-purple-400" /><span>Transfer Ticket</span>
                                    </button>
                                    <button onClick={() => setTicketToResell(selectedTicketForQR)} className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-800">
                                        <Repeat className="h-3.5 w-3.5 text-indigo-400" /><span>Sell on Resale</span>
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="p-12 text-center rounded-2xl glass-panel border border-slate-800 text-slate-500 text-xs">
                                Select a ticket on the left to display dynamic QR pass.
                            </div>
                        )}
                    </div>
                </div>
            )}

            {ticketToTransfer && (
                <TransferTicketModal
                    ticket={ticketToTransfer}
                    isOpen={!!ticketToTransfer}
                    onClose={() => setTicketToTransfer(null)}
                    onSuccess={() => setTickets((prev) => prev.map((t) => (t.id === ticketToTransfer.id ? { ...t, status: "TRANSFERRED" } : t)))}
                />
            )}

            {ticketToResell && (
                <ResaleListingModal
                    ticket={ticketToResell}
                    isOpen={!!ticketToResell}
                    onClose={() => setTicketToResell(null)}
                    onSuccess={() => setTickets((prev) => prev.map((t) => (t.id === ticketToResell.id ? { ...t, status: "LISTED_FOR_RESALE" } : t)))}
                />
            )}
        </div>
    );
}
export default MyTicketsView;
