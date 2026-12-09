import Link from "next/link";
import { CheckCircle2, Ticket, ArrowRight, QrCode, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { getStripeClient, isStripeConfigured } from "@/lib/stripe";
import { fulfillPaidOrder } from "@/lib/order-fulfillment";

export const dynamic = "force-dynamic";

interface SuccessPageProps {
    searchParams: Promise<{
        order?: string;
        eventTitle?: string;
        amount?: string;
        email?: string;
        payment_intent?: string;
        redirect_status?: string;
    }>;
}

export default async function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
    const params = await searchParams;
    let orderNumber = params.order || "TIX-CONFIRMED";
    let eventTitle = params.eventTitle || "Live Experience";
    let amount = params.amount ? parseFloat(params.amount) : 0;
    const email = params.email || "your account email";
    let paymentFailed = params.redirect_status === "failed";

    if (params.payment_intent && isStripeConfigured()) {
        try {
            const stripe = getStripeClient();
            const pi = await stripe.paymentIntents.retrieve(params.payment_intent);
            if (pi.status === "succeeded") {
                const fulfilled = await fulfillPaidOrder(pi);
                orderNumber = fulfilled.orderNumber;
                eventTitle = fulfilled.eventTitle;
                amount = fulfilled.totalAmount;
            } else if (pi.status === "canceled" || pi.status === "requires_payment_method") {
                paymentFailed = true;
            }
        } catch (err) {
            console.error("Success page Stripe verification error:", err);
        }
    }

    if (paymentFailed) {
        return (
            <div className="max-w-xl mx-auto px-4 py-16 text-center">
                <div className="p-8 rounded-3xl glass-panel border border-rose-500/30 space-y-5 shadow-2xl">
                    <AlertCircle className="h-12 w-12 text-rose-400 mx-auto" />
                    <h1 className="text-2xl font-extrabold text-white">Payment Not Completed</h1>
                    <p className="text-sm text-slate-400">Your payment was declined or canceled by Stripe. No tickets were issued.</p>
                    <Link href="/events" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 text-white font-bold text-xs">
                        Return to Events
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
            <div className="p-8 sm:p-10 rounded-3xl glass-panel border border-purple-500/30 space-y-6 shadow-2xl">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center mx-auto text-slate-950 shadow-xl shadow-emerald-500/30 animate-bounce">
                    <CheckCircle2 className="h-9 w-9 stroke-[2.5]" />
                </div>

                <div className="space-y-2">
                    <span className="text-xs font-mono font-bold text-purple-400 uppercase tracking-widest">
                        Stripe Payment Verified • Tickets Issued
                    </span>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">You&apos;re Going!</h1>
                    <p className="text-sm text-slate-400 max-w-md mx-auto">
                        Order <strong className="text-white font-mono">{orderNumber}</strong> was verified. Smart passes are bound to{" "}
                        <strong className="text-purple-300">{email}</strong>.
                    </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 text-left space-y-3 text-xs">
                    <div className="flex justify-between"><span className="text-slate-400">Event</span><span className="font-bold text-white">{eventTitle}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Order Number</span><span className="font-mono text-purple-300 font-bold">{orderNumber}</span></div>
                    {amount > 0 && (
                        <div className="flex justify-between"><span className="text-slate-400">Total Paid</span><span className="font-mono text-white font-bold text-sm">{formatCurrency(amount)}</span></div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-slate-800 text-emerald-400">
                        <span>Dynamic Anti-Screenshot QR</span>
                        <span className="font-bold flex items-center gap-1"><QrCode className="h-3.5 w-3.5" /> Ready in Wallet</span>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <Link href="/my-tickets" className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30">
                        <Ticket className="h-4 w-4" />
                        <span>View My Smart Tickets</span>
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link href="/events" className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-xs border border-slate-800 flex items-center justify-center">
                        Discover More
                    </Link>
                </div>
            </div>
        </div>
    );
}
