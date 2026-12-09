import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

function csvEscape(value: string | number | null | undefined): string {
    const str = String(value ?? "");
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const auth = await requireApiRole([Role.ORGANIZER, Role.SUPER_ADMIN]);
        if (auth.errorResponse) return auth.errorResponse;
        const { dbUser } = auth.ctx;
        const { id } = await params;

        const event = await prisma.event.findUnique({
            where: { id },
            include: { tickets: { include: { ticketTier: true, owner: true }, orderBy: { createdAt: "desc" } } },
        });

        if (!event) return NextResponse.json({ success: false, error: "Event not found." }, { status: 404 });
        if (dbUser.role !== Role.SUPER_ADMIN && event.organizerId !== dbUser.id) {
            return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
        }

        const header = ["Ticket Number", "Attendee Name", "Attendee Email", "Tier", "Price Paid (USD)", "Status", "Seat Info", "Issued At"].join(",");
        const rows = event.tickets.map((t) =>
            [
                csvEscape(t.ticketNumber),
                csvEscape(t.attendeeName || t.owner?.name || "Attendee"),
                csvEscape(t.attendeeEmail || t.owner?.email || ""),
                csvEscape(t.ticketTier.name),
                csvEscape(Number(t.ticketTier.price).toFixed(2)),
                csvEscape(t.status),
                csvEscape(t.seatInfo || ""),
                csvEscape(t.createdAt.toISOString()),
            ].join(",")
        );

        return new NextResponse([header, ...rows].join("\r\n"), {
            status: 200,
            headers: {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition": `attachment; filename="attendees-${event.slug}.csv"`,
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("CSV export error:", error);
        return NextResponse.json({ success: false, error: "Failed to export roster." }, { status: 500 });
    }
}
