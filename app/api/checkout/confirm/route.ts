import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { getStripeClient } from "@/lib/stripe";
import { fulfillPaidOrder } from "@/lib/order-fulfillment";
import { z } from "zod";

const confirmSchema = z.object({
    paymentIntentId: z.string().trim().min(5, "PaymentIntent ID is required."),
});

export async function POST(req: NextRequest) {
    try {
        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;
        const { dbUser } = auth.ctx;

        const body = await req.json();
        const parsed = confirmSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        const stripe = getStripeClient();
        const paymentIntent = await stripe.paymentIntents.retrieve(parsed.data.paymentIntentId);

        if (
            paymentIntent.metadata?.buyerId &&
            paymentIntent.metadata.buyerId !== dbUser.id &&
            dbUser.role !== "SUPER_ADMIN"
        ) {
            return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
        }

        if (paymentIntent.status !== "succeeded") {
            return NextResponse.json(
                { success: false, error: `Payment not completed (status: ${paymentIntent.status}).` },
                { status: 402 }
            );
        }

        const fulfillment = await fulfillPaidOrder(paymentIntent);
        return NextResponse.json({ success: true, ...fulfillment });
    } catch (error) {
        console.error("Checkout confirm error:", error);
        return NextResponse.json(
            { success: false, error: error instanceof Error ? error.message : "Could not verify payment." },
            { status: 500 }
        );
    }
}
