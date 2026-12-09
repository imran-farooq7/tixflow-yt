import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { commitHoldReservation, releaseHoldReservation } from "@/lib/hold-timer";
import crypto from "crypto";

export interface FulfillmentResult {
    alreadyFulfilled: boolean;
    orderNumber: string;
    eventTitle: string;
    totalAmount: number;
    ticketIds: string[];
}

export async function fulfillPaidOrder(paymentIntent: Stripe.PaymentIntent): Promise<FulfillmentResult> {
    if (paymentIntent.status !== "succeeded") {
        throw new Error(`PaymentIntent is not succeeded (status: ${paymentIntent.status}).`);
    }

    const order = await prisma.order.findUnique({
        where: { stripePaymentIntentId: paymentIntent.id },
        include: { event: true, buyer: true, orderItems: true, tickets: true },
    });

    if (!order) {
        throw new Error(`No order found for PaymentIntent ${paymentIntent.id}`);
    }

    if (order.status === "COMPLETED" && order.tickets.length > 0) {
        return {
            alreadyFulfilled: true,
            orderNumber: order.orderNumber,
            eventTitle: order.event.title,
            totalAmount: Number(order.totalAmount),
            ticketIds: order.tickets.map((t) => t.id),
        };
    }

    const meta = paymentIntent.metadata || {};
    const attendeeName = meta.attendeeName || order.buyer.name;
    const attendeeEmail = (meta.attendeeEmail || order.buyer.email).toLowerCase();
    const orderType = meta.orderType || "PRIMARY";
    const reservationToken = meta.reservationToken;
    const resaleId = meta.resaleId;

    const createdTicketIds: string[] = [];

    await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
            where: { id: order.id, status: "PENDING" },
            data: { status: "COMPLETED" },
        });

        if (claimed.count === 0) return;

        if (orderType === "RESALE" && resaleId) {
            const resale = await tx.resaleListing.findUnique({
                where: { id: resaleId },
                include: { ticket: true },
            });

            if (!resale || resale.isSold) throw new Error("RESALE_ALREADY_SOLD");

            await tx.resaleListing.update({
                where: { id: resale.id },
                data: { isSold: true, soldAt: new Date(), buyerId: order.buyerId },
            });

            await tx.ticket.update({
                where: { id: resale.ticketId },
                data: { status: "RESOLD", qrSecret: `REVOKED_${Date.now()}` },
            });

            const newTicketNumber = `TIX-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
            const minted = await tx.ticket.create({
                data: {
                    ticketNumber: newTicketNumber,
                    orderId: order.id,
                    eventId: order.eventId,
                    ticketTierId: resale.ticket.ticketTierId,
                    ownerId: order.buyerId,
                    status: "ACTIVE",
                    qrSecret: crypto.randomBytes(32).toString("hex"),
                    seatInfo: resale.ticket.seatInfo,
                    attendeeName,
                    attendeeEmail,
                    transferredFromId: resale.ticketId,
                },
            });
            createdTicketIds.push(minted.id);
        } else {
            for (const item of order.orderItems) {
                await tx.ticketTier.updateMany({
                    where: { id: item.ticketTierId, availableCapacity: { gte: item.quantity } },
                    data: { availableCapacity: { decrement: item.quantity } },
                });

                for (let i = 0; i < item.quantity; i++) {
                    const ticketNumber = `TIX-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
                    const ticket = await tx.ticket.create({
                        data: {
                            ticketNumber,
                            orderId: order.id,
                            eventId: order.eventId,
                            ticketTierId: item.ticketTierId,
                            ownerId: order.buyerId,
                            status: "ACTIVE",
                            qrSecret: crypto.randomBytes(32).toString("hex"),
                            attendeeName,
                            attendeeEmail,
                        },
                    });
                    createdTicketIds.push(ticket.id);
                }
            }
        }
    });

    if (reservationToken) {
        await commitHoldReservation(reservationToken);
    }

    if (createdTicketIds.length === 0) {
        const existing = await prisma.ticket.findMany({ where: { orderId: order.id }, select: { id: true } });
        return {
            alreadyFulfilled: true,
            orderNumber: order.orderNumber,
            eventTitle: order.event.title,
            totalAmount: Number(order.totalAmount),
            ticketIds: existing.map((t) => t.id),
        };
    }

    return {
        alreadyFulfilled: false,
        orderNumber: order.orderNumber,
        eventTitle: order.event.title,
        totalAmount: Number(order.totalAmount),
        ticketIds: createdTicketIds,
    };
}

export async function cancelPendingOrder(paymentIntentId: string, reservationToken?: string) {
    await prisma.order.updateMany({
        where: { stripePaymentIntentId: paymentIntentId, status: "PENDING" },
        data: { status: "CANCELLED" },
    });
    if (reservationToken) await releaseHoldReservation(reservationToken);
}

export async function refundCompletedOrder(paymentIntentId: string) {
    const order = await prisma.order.findUnique({ where: { stripePaymentIntentId: paymentIntentId } });
    if (!order || order.status === "REFUNDED") return;

    await prisma.$transaction(async (tx) => {
        await tx.order.update({ where: { id: order.id }, data: { status: "REFUNDED" } });
        await tx.ticket.updateMany({
            where: { orderId: order.id, status: { in: ["ACTIVE", "LISTED_FOR_RESALE"] } },
            data: { status: "REFUNDED", qrSecret: `REVOKED_${Date.now()}` },
        });
    });
}
