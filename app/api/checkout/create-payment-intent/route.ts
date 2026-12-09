import { NextRequest, NextResponse } from "next/server";
import { getHoldReservation } from "@/lib/hold-timer";
import { createCheckoutPaymentIntent, calculateMarketplaceSplit, isStripeConfigured } from "@/lib/stripe";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import crypto from "crypto";

const checkoutSchema = z
    .object({
        token: z.string().min(1).optional(),
        resaleId: z.string().min(1).optional(),
        attendeeInfo: z.object({
            name: z.string().trim().min(1, "Attendee name is required.").max(100),
            email: z.string().trim().email("Valid attendee email is required."),
            phone: z.string().trim().max(30).optional(),
        }),
    })
    .refine((d) => Boolean(d.token || d.resaleId), {
        message: "Missing reservation token or resale ID.",
    });

export async function POST(req: NextRequest) {
    try {
        if (!isStripeConfigured()) {
            return NextResponse.json(
                { success: false, error: "Stripe keys are not configured in .env." },
                { status: 503 }
            );
        }

        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;
        const { dbUser: buyer } = auth.ctx;

        const body = await req.json();
        const parsed = checkoutSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.issues[0]?.message || "Invalid checkout payload." },
                { status: 400 }
            );
        }

        const { token, resaleId, attendeeInfo } = parsed.data;
        const attendeeName = attendeeInfo.name;
        const attendeeEmail = attendeeInfo.email.toLowerCase();

        if (token) {
            const hold = await getHoldReservation(token);
            if (!hold) {
                return NextResponse.json(
                    { success: false, error: "Hold reservation expired or invalid. Please select tickets again." },
                    { status: 400 }
                );
            }

            const event = await prisma.event.findUnique({
                where: { id: hold.eventId },
                include: { organizer: true, ticketTiers: true },
            });

            if (!event || event.status !== "PUBLISHED") {
                return NextResponse.json({ success: false, error: "Event not found or unavailable." }, { status: 404 });
            }

            for (const item of hold.items) {
                const tier = event.ticketTiers.find((t) => t.id === item.tierId);
                if (!tier || tier.availableCapacity < item.quantity) {
                    return NextResponse.json({ success: false, error: `Insufficient inventory for ${item.tierName}.` }, { status: 409 });
                }
            }

            const totalTickets = hold.items.reduce((s, i) => s + i.quantity, 0);
            const split = calculateMarketplaceSplit(
                hold.totalAmount,
                Number(event.platformFeePercent),
                Number(event.platformFeeFixed),
                totalTickets
            );

            const orderNumber = `TIX-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

            const paymentIntent = await createCheckoutPaymentIntent({
                amount: hold.totalAmount,
                connectedAccountId: event.organizer?.stripeConnectId || undefined,
                applicationFeeAmount: split.platformCut,
                receiptEmail: attendeeEmail,
                metadata: {
                    orderType: "PRIMARY",
                    orderNumber,
                    reservationToken: token,
                    eventId: event.id,
                    buyerId: buyer.id,
                    buyerEmail: buyer.email,
                    attendeeEmail,
                    attendeeName,
                },
            });

            const order = await prisma.order.create({
                data: {
                    orderNumber,
                    buyerId: buyer.id,
                    eventId: event.id,
                    status: "PENDING",
                    currency: "USD",
                    subtotal: hold.subtotal,
                    serviceFee: hold.serviceFee,
                    processingFee: hold.processingFee,
                    totalAmount: hold.totalAmount,
                    stripePaymentIntentId: paymentIntent.paymentIntentId,
                    expiresAt: new Date(hold.expiresAt),
                    orderItems: {
                        create: hold.items.map((item) => ({
                            ticketTierId: item.tierId,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            totalPrice: item.totalPrice,
                        })),
                    },
                },
            });

            return NextResponse.json({
                success: true,
                orderId: order.id,
                orderNumber,
                clientSecret: paymentIntent.clientSecret,
                paymentIntentId: paymentIntent.paymentIntentId,
                splitSummary: split,
                eventId: event.id,
                eventTitle: event.title,
                totalAmount: hold.totalAmount,
            });
        }

        if (resaleId) {
            const resale = await prisma.resaleListing.findUnique({
                where: { id: resaleId },
                include: { ticket: { include: { event: true, ticketTier: true } } },
            });

            if (!resale || resale.isSold) {
                return NextResponse.json({ success: false, error: "Resale listing no longer available." }, { status: 400 });
            }
            if (resale.sellerId === buyer.id) {
                return NextResponse.json({ success: false, error: "You cannot buy your own resale listing." }, { status: 400 });
            }

            const orderNumber = `RESALE-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
            const resalePrice = Number(resale.resalePrice);
            const serviceFee = 5.0;
            const processingFee = 3.5;
            const totalAmount = Number((resalePrice + serviceFee + processingFee).toFixed(2));

            const paymentIntent = await createCheckoutPaymentIntent({
                amount: totalAmount,
                receiptEmail: attendeeEmail,
                metadata: {
                    orderType: "RESALE",
                    orderNumber,
                    resaleId: resale.id,
                    eventId: resale.ticket.eventId,
                    buyerId: buyer.id,
                    buyerEmail: buyer.email,
                    attendeeEmail,
                    attendeeName,
                },
            });

            const order = await prisma.order.create({
                data: {
                    orderNumber,
                    buyerId: buyer.id,
                    eventId: resale.ticket.eventId,
                    status: "PENDING",
                    currency: "USD",
                    subtotal: resalePrice,
                    serviceFee,
                    processingFee,
                    totalAmount,
                    stripePaymentIntentId: paymentIntent.paymentIntentId,
                    orderItems: {
                        create: [{
                            ticketTierId: resale.ticket.ticketTierId,
                            quantity: 1,
                            unitPrice: resalePrice,
                            totalPrice: resalePrice,
                        }],
                    },
                },
            });

            return NextResponse.json({
                success: true,
                orderId: order.id,
                orderNumber,
                clientSecret: paymentIntent.clientSecret,
                paymentIntentId: paymentIntent.paymentIntentId,
                isResale: true,
                eventId: resale.ticket.eventId,
                eventTitle: resale.ticket.event.title,
                totalAmount,
            });
        }

        return NextResponse.json({ success: false, error: "Missing token or resale ID" }, { status: 400 });
    } catch (error) {
        console.error("Payment intent creation error:", error);
        return NextResponse.json(
            { success: false, error: error instanceof Error ? error.message : "Payment initiation failed." },
            { status: 500 }
        );
    }
}
