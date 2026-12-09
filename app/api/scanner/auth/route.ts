import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const pinAuthSchema = z.object({
    pin: z.string().trim().min(4, "Please enter a valid Gate Staff PIN.").max(12).optional(),
});

async function getEventScanStats(eventId?: string) {
    const where = eventId ? { ticket: { eventId } } : {};

    const [total, successful, duplicates, recentScans] = await Promise.all([
        prisma.ticketScan.count({ where }),
        prisma.ticketScan.count({ where: { ...where, isSuccess: true } }),
        prisma.ticketScan.count({ where: { ...where, isSuccess: false, failureReason: "DUPLICATE_ENTRY" } }),
        prisma.ticketScan.findMany({
            where,
            take: 10,
            orderBy: { scannedAt: "desc" },
            include: { ticket: { include: { ticketTier: true, event: true } } },
        }),
    ]);

    return {
        stats: { total, successful, duplicates },
        recentScans: recentScans.map((s) => ({
            status: s.isSuccess
                ? "VALID"
                : s.failureReason === "DUPLICATE_ENTRY"
                    ? "ALREADY_SCANNED"
                    : s.failureReason?.startsWith("REVOKED")
                        ? "REVOKED"
                        : "INVALID",
            message: s.isSuccess ? "ACCESS GRANTED" : s.failureReason || "Rejected",
            scannedAt: s.scannedAt.toISOString(),
            ticket: {
                ticketNumber: s.ticket.ticketNumber,
                attendeeName: s.ticket.attendeeName || "Attendee",
                attendeeEmail: s.ticket.attendeeEmail || "",
                tierName: s.ticket.ticketTier.name,
                seatInfo: s.ticket.seatInfo || undefined,
                eventTitle: s.ticket.event.title,
            },
        })),
    };
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json().catch(() => ({}));
        const parsed = pinAuthSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid PIN format." }, { status: 400 });
        }

        const normalizedPin = parsed.data.pin?.replace(/[-\s]/g, "");

        if (normalizedPin) {
            const staff = await prisma.scannerStaff.findFirst({
                where: { accessPinCode: normalizedPin, isActive: true },
                include: { event: true },
            });

            if (!staff) {
                return NextResponse.json({ success: false, error: "Invalid or deactivated Gate Staff PIN." }, { status: 401 });
            }

            const { stats, recentScans } = await getEventScanStats(staff.eventId);

            return NextResponse.json({
                success: true,
                mode: "PIN",
                staff: {
                    id: staff.id,
                    staffName: staff.staffName,
                    eventId: staff.eventId,
                    eventTitle: staff.event.title,
                    venueName: staff.event.venueName,
                    city: staff.event.city,
                },
                stats,
                recentScans,
            });
        }

        const authCtx = await getAuthenticatedUser();
        if (authCtx && (authCtx.dbUser.role === "SUPER_ADMIN" || authCtx.dbUser.role === "ORGANIZER" || authCtx.dbUser.role === "SCANNER_STAFF")) {
            const { stats, recentScans } = await getEventScanStats(undefined);

            return NextResponse.json({
                success: true,
                mode: "SESSION",
                staff: {
                    id: authCtx.dbUser.id,
                    staffName: authCtx.dbUser.name,
                    eventId: null,
                    eventTitle: authCtx.dbUser.role === "SUPER_ADMIN" ? "All Platform Events (Super Admin)" : "All Managed Events (Organizer)",
                    venueName: "Multi-Gate Console",
                    city: "",
                },
                stats,
                recentScans,
            });
        }

        return NextResponse.json({ success: false, error: "Please enter a valid 6-digit Gate Staff PIN to unlock the scanner." }, { status: 401 });
    } catch (error) {
        console.error("Scanner auth error:", error);
        return NextResponse.json({ success: false, error: "Scanner authentication failed." }, { status: 500 });
    }
}
