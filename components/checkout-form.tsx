"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { ReservationHold, ResaleListingData, EventData } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { HoldCountdownTimer } from "./hold-countdown-timer";
import { useAuth } from "@/components/auth-context";
import { ShieldCheck, Lock, User, Mail, Phone, ArrowRight, AlertCircle, Ticket, CreditCard } from "lucide-react";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || "";
const isPublishableKeyValid = publishableKey.startsWith("pk_test_") || publishableKey.startsWith("pk_live_");

function StripePaymentStep({
    orderNumber,
    eventTitle,
    totalAmount,
    email,
}: {
    orderNumber: string;
    eventTitle: string;
    totalAmount: number;
    email: string;
}) {
    const stripe = useStripe();
    const elements = useElements();
    const router = useRouter();
    const [isConfirming, setIsConfirming] = useState(false);
    const [payError, setPayError] = useState<string | null>(null);

    const handleConfirmPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!stripe || !elements) return;

        setIsConfirming(true);
        setPayError(null);

        try {
            const returnUrl = `${window.location.origin}/checkout/success?order=${encodeURIComponent(orderNumber)}&eventTitle=${encodeURIComponent(eventTitle)}&amount=${totalAmount}&email=${encodeURIComponent(email)}`;

            const { error, paymentIntent } = await stripe.confirmPayment({
                elements,
                confirmParams: { return_url: returnUrl },
                redirect: "if_required",
            });

            if (error) {
                setPayError(error.message || "Payment declined. Check your card details.");
                setIsConfirming(false);
                return;
            }

            if (paymentIntent && paymentIntent.status === "succeeded") {
                const confirmRes = await fetch("/api/checkout/confirm", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ paymentIntentId: paymentIntent.id }),
                });
                const confirmData = await confirmRes.json();
                if (!confirmRes.ok || !confirmData.success) {
                    setPayError(confirmData.error || "Payment succeeded, syncing tickets...");
                    setIsConfirming(false);
                    return;
                }

                router.push(
                    `/checkout/success?order=${encodeURIComponent(confirmData.orderNumber || orderNumber)}&eventTitle=${encodeURIComponent(confirmData.eventTitle || eventTitle)}&amount=${totalAmount}&email=${encodeURIComponent(email)}&payment_intent=${encodeURIComponent(paymentIntent.id)}`
                );
            } else {
                setPayError("Payment is processing. Check My Tickets shortly.");
                setIsConfirming(false);
            }
        } catch {
            setPayError("Unexpected payment error occurred.");
            setIsConfirming(false);
        }
    };

    return (
        <form onSubmit={handleConfirmPayment} className="space-y-5">
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                <PaymentElement options={{ layout: "tabs" }} />
            </div>

            {payError && (
                <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 text-xs text-rose-300 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{payError}</span>
                </div>
            )}

            <button
                type="submit"
                disabled={isConfirming || !stripe || !elements}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:opacity-90 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-2xl shadow-purple-600/40"
            >
                {isConfirming ? (
                    <span>Confirming Payment with Stripe...</span>
                ) : (
                    <>
                        <Lock className="h-4 w-4" />
                        <span>Pay {formatCurrency(totalAmount)} &amp; Issue Tickets</span>
                        <ArrowRight className="h-4 w-4" />
                    </>
                )}
            </button>
        </form>
    );
}

export function CheckoutForm({
    initialHold,
    resaleItem,
    event,
}: {
    initialHold?: ReservationHold | null;
    resaleItem?: ResaleListingData | null;
    event?: EventData | null;
}) {
    const router = useRouter();
    const { currentUser, isLoggedIn, isAuthReady } = useAuth();
    const [hold, setHold] = useState<ReservationHold | null>(initialHold || null);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [isInitializingStripe, setIsInitializingStripe] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [clientSecret, setClientSecret] = useState<string | null>(null);
    const [orderNumber, setOrderNumber] = useState("");
    const [orderEventTitle, setOrderEventTitle] = useState(event?.title || resaleItem?.eventTitle || "Live Experience");

    const stripePromise = useMemo(() => (isPublishableKeyValid ? loadStripe(publishableKey) : null), []);

    useEffect(() => {
        if (isLoggedIn && currentUser) {
            setName((prev) => prev || currentUser.name || "");
            setEmail((prev) => prev || currentUser.email || "");
        }
    }, [isLoggedIn, currentUser]);

    if (!hold && !resaleItem) {
        return (
            <div className="max-w-xl mx-auto p-8 rounded-2xl glass-panel border border-slate-800 text-center space-y-4 my-12">
                <AlertCircle className="h-10 w-10 text-rose-400 mx-auto" />
                <h2 className="text-xl font-bold text-white">No Active Reservation Found</h2>
                <p className="text-sm text-slate-400">Your reservation timer may have expired, or no tickets were selected.</p>
                <button onClick={() => router.push("/events")} className="px-6 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold">
                    Browse Events
                </button>
            </div>
        );
    }

    const items = hold
        ? hold.items
        : [{ tierId: resaleItem!.ticketId, tierName: `${resaleItem!.tierName} (Verified Resale)`, quantity: 1, unitPrice: resaleItem!.resalePrice, totalPrice: resaleItem!.resalePrice }];

    const subtotal = hold ? hold.subtotal : resaleItem!.resalePrice;
    const serviceFee = hold ? hold.serviceFee : 5.0;
    const processingFee = hold ? hold.processingFee : 3.5;
    const totalAmount = hold ? hold.totalAmount : Number((subtotal + serviceFee + processingFee).toFixed(2));

    const handleInitializePayment = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim() || !email.trim()) {
            return setErrorMessage("Please fill in attendee name and email.");
        }
        if (!isLoggedIn || !currentUser) {
            return setErrorMessage("Please login to complete purchase.");
        }
        if (!isPublishableKeyValid) return setErrorMessage("stripe publishble key is not configured")
        setIsInitializingStripe(true)
        setErrorMessage(null)
        try {
            const res = await fetch("/api/checkout/create-payment-intent", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    token: hold?.reservationToken,
                    resaleId: resaleItem?.id,
                    attendeeInfo: { name, email, phone },

                })
            })
            const data = await res.json()
            if (!data.success) {
                throw new Error(data.error || "Failed to create payment intent")
            }
            setClientSecret(data.clientSecret)
            setOrderNumber(data.orderNumber)
            setOrderEventTitle(data.eventTitle || orderEventTitle)
        } catch (error) {
            setErrorMessage("Failed to create payment intent")
        } finally {
            setIsInitializingStripe(false)
        }
    }
    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="mb-6 space-y-2">
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Secure Checkout</h1>
                <p className="text-xs text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span>PCI-DSS Compliant • Live Stripe Elements &amp; Connect Settlement</span>
                </p>
            </div>

            {hold && (
                <div className="mb-8">
                    <HoldCountdownTimer
                        expiresAt={hold.expiresAt}
                        onExpired={() => {
                            setHold(null);
                            setClientSecret(null);
                            setErrorMessage("Your reservation hold has expired. Please select tickets again.");
                        }}
                    />
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-6">
                    <form onSubmit={handleInitializePayment} className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center">1</div>
                                <h3 className="font-bold text-white text-base">Attendee Information</h3>
                            </div>
                            {clientSecret && <span className="text-[11px] font-mono text-emerald-400 font-semibold">Order {orderNumber} Ready</span>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="sm:col-span-2">
                                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Full Name</label>
                                <div className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 rounded-xl border border-slate-800">
                                    <User className="h-4 w-4 text-slate-400" />
                                    <input
                                        type="text"
                                        required
                                        disabled={!!clientSecret}
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Full name for ticket pass"
                                        className="w-full bg-transparent text-xs text-white focus:outline-none disabled:opacity-60"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Email (Ticket Delivery)</label>
                                <div className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 rounded-xl border border-slate-800">
                                    <Mail className="h-4 w-4 text-slate-400" />
                                    <input
                                        type="email"
                                        required
                                        disabled={!!clientSecret}
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@example.com"
                                        className="w-full bg-transparent text-xs text-white focus:outline-none disabled:opacity-60"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Phone (Optional)</label>
                                <div className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 rounded-xl border border-slate-800">
                                    <Phone className="h-4 w-4 text-slate-400" />
                                    <input
                                        type="tel"
                                        disabled={!!clientSecret}
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="+1 (555) 234-5678"
                                        className="w-full bg-transparent text-xs text-white focus:outline-none disabled:opacity-60"
                                    />
                                </div>
                            </div>
                        </div>

                        {isAuthReady && !isLoggedIn && (
                            <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-600/40 text-xs text-amber-200 flex items-center justify-between gap-3">
                                <span>Sign in to securely bind these tickets to your digital wallet.</span>
                                <button type="button" onClick={() => router.push("/auth/login")} className="px-4 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs">
                                    Sign In
                                </button>
                            </div>
                        )}

                        {errorMessage && (
                            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/50 text-xs text-rose-300 flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        {!clientSecret && (
                            <button
                                type="submit"
                                disabled={isInitializingStripe || !isLoggedIn}
                                className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30"
                            >
                                <CreditCard className="h-4 w-4" />
                                <span>{isInitializingStripe ? "Preparing Stripe Session..." : "Continue to Payment"}</span>
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        )}
                    </form>

                    {clientSecret && stripePromise && (
                        <div className="p-6 rounded-2xl glass-panel border border-purple-500/40 space-y-4">
                            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                                <div className="h-6 w-6 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center">2</div>
                                <h3 className="font-bold text-white text-base">Payment Details (Stripe)</h3>
                            </div>

                            <Elements
                                stripe={stripePromise}
                                options={{
                                    clientSecret,
                                    appearance: {
                                        theme: "night",
                                        variables: { colorPrimary: "#9333ea", colorBackground: "#0f172a", colorText: "#f8fafc", colorDanger: "#fb7185", borderRadius: "12px" },
                                    },
                                }}
                            >
                                <StripePaymentStep orderNumber={orderNumber} eventTitle={orderEventTitle} totalAmount={totalAmount} email={email} />
                            </Elements>
                        </div>
                    )}
                </div>

                {/* Order Summary */}
                <div className="lg:col-span-5">
                    <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-6 sticky top-24">
                        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                            <Ticket className="h-5 w-5 text-purple-400" />
                            <h3 className="font-bold text-white text-base">Order Summary</h3>
                        </div>

                        {event && (
                            <div className="space-y-1">
                                <h4 className="font-bold text-white text-sm">{event.title}</h4>
                                <p className="text-xs text-slate-400">{event.venueName} • {event.city}</p>
                            </div>
                        )}

                        <div className="space-y-3 border-t border-slate-800 pt-4">
                            {items.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center text-xs">
                                    <div>
                                        <span className="text-white font-semibold">{item.tierName}</span>
                                        <span className="text-slate-500 block">Qty: {item.quantity} × {formatCurrency(item.unitPrice)}</span>
                                    </div>
                                    <span className="text-white font-mono font-bold">{formatCurrency(item.totalPrice)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-400">
                            <div className="flex justify-between"><span>Subtotal</span><span className="text-white">{formatCurrency(subtotal)}</span></div>
                            <div className="flex justify-between"><span>Marketplace Service Fee</span><span className="text-white">{formatCurrency(serviceFee)}</span></div>
                            <div className="flex justify-between"><span>Card Processing &amp; Tax</span><span className="text-white">{formatCurrency(processingFee)}</span></div>
                            <div className="flex justify-between items-center text-sm font-black text-white pt-3 border-t border-slate-800">
                                <span>Total Due</span>
                                <span className="text-xl font-mono text-purple-300">{formatCurrency(totalAmount)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
export default CheckoutForm;
