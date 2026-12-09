"use client";

import { useState } from "react";
import { TicketData } from "@/lib/types";
import { Send, AlertTriangle, CheckCircle2, X } from "lucide-react";

interface TransferTicketModalProps {
    ticket: TicketData;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function TransferTicketModal({ ticket, isOpen, onClose, onSuccess }: TransferTicketModalProps) {
    const [recipientEmail, setRecipientEmail] = useState("");
    const [recipientName, setRecipientName] = useState("");
    const [isTransferring, setIsTransferring] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [transferred, setTransferred] = useState(false);

    if (!isOpen) return null;

    const handleTransfer = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!recipientEmail) return setError("Please enter the recipient's email.");

        setIsTransferring(true);
        setError(null);

        try {
            const res = await fetch(`/api/tickets/${ticket.id}/transfer`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ recipientEmail, recipientName }),
            });

            const data = await res.json();
            if (!res.ok || !data.success) {
                setError(data.error || "Failed to transfer ticket.");
                setIsTransferring(false);
                return;
            }

            setTransferred(true);
            setTimeout(() => {
                onSuccess();
                onClose();
            }, 2000);
        } catch {
            setError("Network error occurred. Please try again.");
            setIsTransferring(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="relative w-full max-w-md p-6 rounded-3xl glass-panel border border-purple-500/30 shadow-2xl space-y-5">
                <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                    <X className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                        <Send className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="font-bold text-white text-base">Transfer Ticket to Friend</h3>
                        <p className="text-xs text-slate-400">{ticket.ticketTierName} • {ticket.eventTitle}</p>
                    </div>
                </div>

                {transferred ? (
                    <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-800 text-center space-y-2">
                        <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
                        <h4 className="font-bold text-white text-sm">Transfer Complete!</h4>
                        <p className="text-xs text-emerald-300">
                            Sent to {recipientEmail}. Your original QR code has been permanently voided.
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleTransfer} className="space-y-4">
                        <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-800/40 text-[11px] text-amber-300 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span><strong>Irreversible Action:</strong> Once confirmed, your QR code is revoked and a brand new ticket is minted for the recipient.</span>
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Recipient Name</label>
                            <input
                                type="text"
                                value={recipientName}
                                onChange={(e) => setRecipientName(e.target.value)}
                                placeholder="e.g. Jordan Smith"
                                className="w-full px-3.5 py-2.5 bg-slate-900 rounded-xl border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Recipient Email *</label>
                            <input
                                type="email"
                                required
                                value={recipientEmail}
                                onChange={(e) => setRecipientEmail(e.target.value)}
                                placeholder="friend@example.com"
                                className="w-full px-3.5 py-2.5 bg-slate-900 rounded-xl border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>

                        {error && <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800 text-xs text-rose-300">{error}</div>}

                        <div className="flex gap-2 pt-2">
                            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-slate-900 text-slate-400 font-semibold text-xs">
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isTransferring}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs disabled:opacity-50"
                            >
                                {isTransferring ? "Transferring..." : "Confirm Transfer"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
export default TransferTicketModal;
