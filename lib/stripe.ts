import Stripe from "stripe";

const rawStripeKey = process.env.STRIPE_SECRET_KEY?.trim() || "";

export function isStripeConfigured(): boolean {
    return (
        rawStripeKey.length > 0 &&
        !rawStripeKey.includes("placeholder") &&
        (rawStripeKey.startsWith("sk_test_") || rawStripeKey.startsWith("sk_live_"))
    );
}

let stripeSingleton: Stripe | null = null;

export function getStripeClient(): Stripe {
    if (!isStripeConfigured()) {
        throw new Error("Stripe is not configured. Set STRIPE_SECRET_KEY in .env.");
    }
    if (!stripeSingleton) {
        stripeSingleton = new Stripe(rawStripeKey, {
            apiVersion: "2025-02-24.acacia" as unknown as Stripe.LatestApiVersion,
            typescript: true,
        });
    }
    return stripeSingleton;
}

export function calculateMarketplaceSplit(
    totalTicketAmount: number,
    platformFeePercent: number = 5.0,
    platformFeeFixed: number = 1.5,
    ticketCount: number = 1
) {
    const totalAmountCents = Math.round(totalTicketAmount * 100);
    const platformCut = totalTicketAmount * (platformFeePercent / 100) + platformFeeFixed * ticketCount;
    const applicationFeeCents = Math.min(totalAmountCents, Math.round(platformCut * 100));
    const organizerPayoutCents = Math.max(0, totalAmountCents - applicationFeeCents);

    return {
        totalAmountCents,
        applicationFeeCents,
        organizerPayoutCents,
        platformCut: Number(platformCut.toFixed(2)),
        organizerPayout: Number((organizerPayoutCents / 100).toFixed(2)),
    };
}

export async function createCheckoutPaymentIntent({
    amount,
    currency = "usd",
    connectedAccountId,
    applicationFeeAmount,
    receiptEmail,
    metadata,
}: {
    amount: number;
    currency?: string;
    connectedAccountId?: string;
    applicationFeeAmount?: number;
    receiptEmail?: string;
    metadata: Record<string, string>;
}) {
    const stripe = getStripeClient();
    const amountCents = Math.max(50, Math.round(amount * 100));
    const feeCents = applicationFeeAmount
        ? Math.min(amountCents, Math.round(applicationFeeAmount * 100))
        : undefined;

    const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
        amount: amountCents,
        currency,
        automatic_payment_methods: { enabled: true },
        receipt_email: receiptEmail,
        metadata,
    };

    const isValidConnectAccount =
        connectedAccountId &&
        connectedAccountId.startsWith("acct_") &&
        !connectedAccountId.includes("Mock") &&
        !connectedAccountId.includes("live_");

    if (isValidConnectAccount && feeCents && feeCents > 0) {
        paymentIntentParams.transfer_data = { destination: connectedAccountId };
        paymentIntentParams.application_fee_amount = feeCents;
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);
    if (!paymentIntent.client_secret) {
        throw new Error("Stripe PaymentIntent did not return a client_secret.");
    }

    return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
    };
}
