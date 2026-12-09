import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripeClient } from "@/lib/stripe";
import { fulfillPaidOrder, cancelPendingOrder, refundCompletedOrder } from "@/lib/order-fulfillment";

export async function POST(req: NextRequest) {
    try {
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
        const signature = req.headers.get("stripe-signature");

        if (!webhookSecret || webhookSecret.includes("placeholder")) {
            return NextResponse.json({ success: false, error: "STRIPE_WEBHOOK_SECRET not configured." }, { status: 503 });
        }
        if (!signature) {
            return NextResponse.json({ success: false, error: "Missing stripe-signature header." }, { status: 400 });
        }

        const rawBody = await req.text();
        const stripe = getStripeClient();

        let event: Stripe.Event;
        try {
            event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
        } catch (err) {
            console.error("Stripe webhook verification failed:", err);
            return NextResponse.json({ success: false, error: "Invalid Stripe signature." }, { status: 400 });
        }

        switch (event.type) {
            case "payment_intent.succeeded": {
                const paymentIntent = event.data.object as Stripe.PaymentIntent;
                await fulfillPaidOrder(paymentIntent);
                break;
            }
            case "payment_intent.payment_failed":
            case "payment_intent.canceled": {
                const paymentIntent = event.data.object as Stripe.PaymentIntent;
                await cancelPendingOrder(paymentIntent.id, paymentIntent.metadata?.reservationToken);
                break;
            }
            case "charge.refunded": {
                const charge = event.data.object as Stripe.Charge;
                const piId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
                if (piId) await refundCompletedOrder(piId);
                break;
            }
            default:
                break;
        }

        return NextResponse.json({ received: true, type: event.type });
    } catch (error) {
        console.error("Webhook error:", error);
        return NextResponse.json({ success: false, error: "Webhook processing error" }, { status: 500 });
    }
}
