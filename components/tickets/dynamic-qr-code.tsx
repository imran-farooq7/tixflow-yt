"use client";

import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, Clock } from "lucide-react";

interface DynamicQRCodeProps {
    ticketId: string;
    ticketNumber: string;
    attendeeName: string;
}

export function DynamicQRCode({ ticketId, ticketNumber, attendeeName }: DynamicQRCodeProps) {
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
    const [expiresIn, setExpiresIn] = useState<number>(20);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const fetchDynamicQR = async () => {
        setIsLoading(true)
        try {
            const response = await fetch(`/api/tickets/${ticketId}/dynamic-qr`);
            const data = await response.json();
            if (data.success) {
                setQrDataUrl(data.qrDataUrl);
                setExpiresIn(data.expiresIn || 20)
            }
        } catch (error) {
            console.error(error);
        }
        finally {
            setIsLoading(false);
        }

    }

    useEffect(() => {
        fetchDynamicQR();

        const interval = setInterval(() => {
            setExpiresIn((prev) => {
                if (prev <= 1) {
                    fetchDynamicQR();
                    return 20;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [ticketId]);

    const progress = ((20 - expiresIn) / 20) * 100;

    return (
        <div className="flex flex-col items-center p-6 bg-slate-900/90 rounded-2xl border border-purple-500/30 text-center space-y-4 shadow-2xl relative overflow-hidden">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-[11px] font-semibold text-purple-300">
                <ShieldCheck className="h-3.5 w-3.5 text-purple-400" />
                <span>Anti-Screenshot Dynamic QR</span>
            </div>

            <div className="relative p-3 bg-white rounded-2xl shadow-inner flex items-center justify-center min-h-[220px] min-w-[220px]">
                {isLoading || !qrDataUrl ? (
                    <div className="flex flex-col items-center gap-2 text-slate-900">
                        <RefreshCw className="h-8 w-8 animate-spin text-purple-600" />
                        <span className="text-xs font-semibold">Generating Cryptographic Token...</span>
                    </div>
                ) : (
                    <img src={qrDataUrl} alt="Dynamic Ticket QR Code" className="w-56 h-56 rounded-lg" />
                )}
            </div>

            <div className="w-full max-w-xs space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-purple-400" />
                        <span>Rotates in:</span>
                    </span>
                    <span className="font-mono font-bold text-purple-300">{expiresIn}s</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                        className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-1000 ease-linear rounded-full"
                        style={{ width: `${100 - progress}%` }}
                    />
                </div>
            </div>

            <div className="space-y-1 pt-1">
                <span className="text-xs font-mono font-bold text-white block">{ticketNumber}</span>
                <span className="text-[11px] text-slate-400 block">
                    Attendee: <strong className="text-slate-200">{attendeeName}</strong>
                </span>
            </div>

            <p className="text-[10px] text-slate-500 max-w-xs leading-tight">
                Present this screen directly at the gate. Static screenshots are invalidated by the scanner.
            </p>
        </div>
    );
}
export default DynamicQRCode;
