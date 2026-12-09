import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import crypto from "crypto";

const transferSchema = z.object({
    recipientEmail: z.string().trim().email("Please provide a valid recipient email address."),
    recipientName: z.string().trim().min(1).max(100).optional(),
});

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;

        const { id } = await params;
        const { dbUser } = auth.ctx;

        const body = await req.json();
        const parsed = transferSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.issues[0]?.message || "Invalid input." },
                { status: 400 }
            );
        }

        const recipientEmail = parsed.data.recipientEmail.toLowerCase();
        const recipientName = parsed.data.recipientName?.trim();

        if (recipientEmail === dbUser.email.toLowerCase()) {
            return NextResponse.json({ success: false, error: "You cannot transfer a ticket to your own email." }, { status: 400 });
        }

        const ticket = await prisma.ticket.findUnique({ where: { id } });
        if (!ticket) {
            return NextResponse.json({ success: false, error: "Ticket not found." }, { status: 404 });
        }
        if (ticket.ownerId !== dbUser.id && dbUser.role !== "SUPER_ADMIN") {
            return NextResponse.json({ success: false, error: "Forbidden: You do not own this ticket." }, { status: 403 });
        }
        if (ticket.status !== "ACTIVE") {
            return NextResponse.json({ success: false, error: `Ticket cannot be transferred (status: ${ticket.status})` }, { status: 400 });
        }

        const newTicketNumber = `TIX-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

        await prisma.$transaction(async (tx) => {
            const revoked = await tx.ticket.updateMany({
                where: { id: ticket.id, status: "ACTIVE" },
                data: { status: "TRANSFERRED", qrSecret: `REVOKED_${Date.now()}` },
            });

            if (revoked.count === 0) throw new Error("TICKET_ALREADY_CHANGED");

            let recipient = await tx.user.findFirst({
                where: { email: { equals: recipientEmail, mode: "insensitive" } },
            });

            if (!recipient) {
                recipient = await tx.user.create({
                    data: { email: recipientEmail, name: recipientName || recipientEmail.split("@")[0], role: "BUYER" },
                });
            }

            await tx.ticket.create({
                data: {
                    ticketNumber: newTicketNumber,
                    orderId: ticket.orderId,
                    eventId: ticket.eventId,
                    ticketTierId: ticket.ticketTierId,
                    ownerId: recipient.id,
                    seatInfo: ticket.seatInfo,
                    attendeeName: recipientName || recipient.name,
                    attendeeEmail: recipientEmail,
                    status: "ACTIVE",
                    qrSecret: crypto.randomBytes(32).toString("hex"),
                    transferredFromId: ticket.id,
                },
            });
        });

        return NextResponse.json({
            success: true,
            message: `Ticket successfully transferred to ${recipientEmail}. Original QR code has been revoked.`,
            newTicketNumber,
        });
    } catch (error) {
        if (error instanceof Error && error.message === "TICKET_ALREADY_CHANGED") {
            return NextResponse.json({ success: false, error: "Ticket is no longer active for transfer." }, { status: 409 });
        }
        console.error("Ticket transfer error:", error);
        return NextResponse.json({ success: false, error: "Ticket transfer failed." }, { status: 500 });
    }
}
