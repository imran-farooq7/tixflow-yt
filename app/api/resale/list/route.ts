import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { getPlatformConfig } from "@/lib/platform-config";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const resaleListSchema = z.object({
    ticketId: z.string().min(1, "Ticket ID is required."),
    resalePrice: z.coerce.number().positive("Please provide a valid positive resale price."),
});

export async function POST(req: NextRequest) {
    try {
        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;

        const { dbUser } = auth.ctx;
        const body = await req.json();
        const parsed = resaleListSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.issues[0]?.message || "Invalid input." },
                { status: 400 }
            );
        }

        const { ticketId, resalePrice } = parsed.data;
        const priceNum = Number(resalePrice.toFixed(2));

        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId },
            include: { ticketTier: true },
        });

        if (!ticket) {
            return NextResponse.json({ success: false, error: "Ticket not found." }, { status: 404 });
        }
        if (ticket.ownerId !== dbUser.id && dbUser.role !== "SUPER_ADMIN") {
            return NextResponse.json({ success: false, error: "Forbidden: You do not own this ticket." }, { status: 403 });
        }
        if (ticket.status !== "ACTIVE") {
            return NextResponse.json({ success: false, error: `Ticket cannot be listed (status: ${ticket.status})` }, { status: 400 });
        }

        const pricePaid = Number(ticket.ticketTier.price);
        const platformConfig = await getPlatformConfig();
        const capPct = platformConfig.resalePriceCapPct;
        const maxAllowed = Number((pricePaid * (capPct / 100)).toFixed(2));

        if (priceNum > maxAllowed) {
            return NextResponse.json(
                { success: false, error: `Anti-scalping violation: Resale price cannot exceed ${capPct}% ($${maxAllowed.toFixed(2)}).` },
                { status: 400 }
            );
        }

        const newListing = await prisma.$transaction(async (tx) => {
            const updated = await tx.ticket.updateMany({
                where: { id: ticket.id, status: "ACTIVE" },
                data: { status: "LISTED_FOR_RESALE" },
            });
            if (updated.count === 0) throw new Error("TICKET_NOT_ACTIVE");

            return tx.resaleListing.create({
                data: {
                    ticketId: ticket.id,
                    sellerId: ticket.ownerId,
                    originalPrice: pricePaid,
                    resalePrice: priceNum,
                    maxAllowedPrice: maxAllowed,
                    isSold: false,
                },
            });
        });

        return NextResponse.json({
            success: true,
            message: `Ticket listed for verified resale at $${priceNum.toFixed(2)}.`,
            listingId: newListing.id,
        });
    } catch (error) {
        if (error instanceof Error && error.message === "TICKET_NOT_ACTIVE") {
            return NextResponse.json({ success: false, error: "Ticket is no longer active." }, { status: 409 });
        }
        console.error("Resale listing error:", error);
        return NextResponse.json({ success: false, error: "Failed to list ticket for resale." }, { status: 500 });
    }
}
