import { NextRequest, NextResponse } from "next/server";
import { createHoldReservation, getActiveTiersHold } from "@/lib/hold-timer";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const reserveSchema = z.object({
    eventId: z.string().min(1, "Event ID is required."),
    items: z
        .array(
            z.object({
                tierId: z.string().min(1, "Tier ID is required."),
                quantity: z.coerce.number().int().min(1).max(20),
            })
        )
        .min(1, "Please select at least one ticket."),
});
export const POST = async (req: NextRequest) => {
    try {
        const body = await req.json()
        const parsed = reserveSchema.safeParse(body)
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid request" }, { status: 400 })
        }
        const { eventId, items } = parsed.data
        const event = await prisma.event.findUnique({
            where: { id: eventId }, include: { ticketTiers: true }
        })
        if (!event || event.status !== "PUBLISHED") {
            return NextResponse.json({ error: "Event not found or not published" }, { status: 404 })
        }
        const verifiedItems: { tierId: string, tierName: string, quantity: number, price: number }[] = []
        for (const item of items) {
            const tier = event.ticketTiers.find(t => t.id === item.tierId)
            if (!tier) {
                return NextResponse.json({ success: false, error: "Tier not found or not available" }, { status: 404 })
            }
            if (item.quantity < tier.minPerOrder || item.quantity > tier.maxPerOrder) {
                return NextResponse.json({ success: false, error: `Quantity must be between ${tier.minPerOrder} and ${tier.maxPerOrder} for ${tier.name}` }, { status: 400 })
            }
            const activeHolds = await getActiveTiersHold(tier.id)
            const effectiveAvailable = Math.max(0, tier.availableCapacity - activeHolds)

            if (item.quantity > effectiveAvailable) {
                return NextResponse.json({ success: false, error: effectiveAvailable === 0 ? `All remaining tickets for ${tier.name} have been reserved. ` : `Only ${effectiveAvailable} tickets remaining for ${tier.name}.` }, { status: 409 })
            }
            verifiedItems.push({
                tierId: tier.id,
                tierName: tier.name,
                quantity: item.quantity,
                price: Number(tier.price),
            })
            const holdResult = await createHoldReservation(eventId, verifiedItems, Number(event.platformFeePercent), Number(event.platformFeeFixed))
            if (!holdResult.success || !holdResult.hold) {
                return NextResponse.json({ success: false, error: "Failed to reserve seats" }, { status: 500 })
            }
            return NextResponse.json({ success: true, hold: holdResult.hold });
            return NextResponse.json({ success: true, hold: holdResult.hold }, { status: 400 });


        }

    } catch (error) {
        console.log("[RESERVE_ERROR]", error)
        return NextResponse.json({ success: false, error: "An unexpected error occurred" }, { status: 500 })
    }

}