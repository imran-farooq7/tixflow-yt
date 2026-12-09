import { NextRequest, NextResponse } from "next/server";
import { verifyDynamicTicketToken } from "@/lib/qr";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const validateSchema = z.object({
    tokenString: z.string().trim().min(1, "Missing QR token string."),
    gateName: z.string().trim().min(1).max(100).default("Main Gate"),
    staffPin: z.string().trim().optional(),
    staffName: z.string().trim().max(100).optional(),
});

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const parsed = validateSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid scan payload." }, { status: 400 });
        }

        const { tokenString, gateName, staffPin } = parsed.data;
        const normalizedPin = staffPin?.replace(/[-\s]/g, "");
        const authCtx = await getAuthenticatedUser();

        let authorizedStaffRecord = null;
        if (normalizedPin) {
            authorizedStaffRecord = await prisma.scannerStaff.findFirst({
                where: { accessPinCode: normalizedPin, isActive: true },
                include: { event: true },
            });
        }

        const isPrivilegedUser =
            authCtx?.dbUser.role === "SUPER_ADMIN" ||
            authCtx?.dbUser.role === "ORGANIZER" ||
            authCtx?.dbUser.role === "SCANNER_STAFF";

        if (!authorizedStaffRecord && !isPrivilegedUser) {
            return NextResponse.json({ success: false, error: "Unauthorized scanner device. Enter a valid Staff PIN." }, { status: 401 });
        }

        let ticketLookup = "";
        let isDirectNumber = false;
        if (tokenString.startsWith("TIX:")) {
            ticketLookup = tokenString.split(":")[1] || "";
        } else {
            isDirectNumber = true;
            ticketLookup = tokenString.trim();
        }

        const ticket = await prisma.ticket.findFirst({
            where: { OR: [{ id: ticketLookup }, { ticketNumber: { equals: ticketLookup, mode: "insensitive" } }] },
            include: {
                event: true,
                ticketTier: true,
                scans: { where: { isSuccess: true }, orderBy: { scannedAt: "desc" }, take: 1, include: { scannerStaff: true } },
            },
        });

        if (!ticket) {
            return NextResponse.json({
                success: true,
                result: { status: "INVALID", message: "Ticket not found in system database.", scannedAt: new Date().toISOString() },
            });
        }

        if (authorizedStaffRecord && authorizedStaffRecord.eventId !== ticket.eventId) {
            return NextResponse.json({ success: false, error: "This Staff PIN is not authorized for this ticket's event." }, { status: 403 });
        }

        if (!authorizedStaffRecord && authCtx && authCtx.dbUser.role === "ORGANIZER" && ticket.event.organizerId !== authCtx.dbUser.id) {
            return NextResponse.json({ success: false, error: "Forbidden: You are not the organizer for this event." }, { status: 403 });
        }

        const scannerUserId = authCtx?.dbUser.id || ticket.event.organizerId;

        if (ticket.status === "TRANSFERRED" || ticket.status === "RESOLD" || ticket.status === "VOID" || ticket.status === "REFUNDED") {
            await prisma.ticketScan.create({
                data: { ticketId: ticket.id, scannerStaffId: scannerUserId, gateName, isSuccess: false, failureReason: `REVOKED (${ticket.status})` },
            });

            return NextResponse.json({
                success: true,
                result: {
                    status: "REVOKED",
                    message: `Ticket has been ${ticket.status.toLowerCase()} and is no longer valid for entry.`,
                    scannedAt: new Date().toISOString(),
                    ticket: {
                        ticketNumber: ticket.ticketNumber,
                        attendeeName: ticket.attendeeName || "Attendee",
                        attendeeEmail: ticket.attendeeEmail || "",
                        tierName: ticket.ticketTier.name,
                        eventTitle: ticket.event.title,
                    },
                },
            });
        }

        if (ticket.status === "SCANNED") {
            const lastScan = ticket.scans[0];
            await prisma.ticketScan.create({
                data: { ticketId: ticket.id, scannerStaffId: scannerUserId, gateName, isSuccess: false, failureReason: "DUPLICATE_ENTRY" },
            });

            return NextResponse.json({
                success: true,
                result: {
                    status: "ALREADY_SCANNED",
                    message: "DUPLICATE ENTRY DETECTED. Ticket was already scanned at gate.",
                    scannedAt: new Date().toISOString(),
                    ticket: {
                        ticketNumber: ticket.ticketNumber,
                        attendeeName: ticket.attendeeName || "Attendee",
                        attendeeEmail: ticket.attendeeEmail || "",
                        tierName: ticket.ticketTier.name,
                        eventTitle: ticket.event.title,
                        seatInfo: ticket.seatInfo || undefined,
                    },
                    previousScan: lastScan
                        ? { scannedAt: lastScan.scannedAt.toISOString(), gateName: lastScan.gateName, scannerName: lastScan.scannerStaff?.name || "Gate Staff" }
                        : undefined,
                },
            });
        }

        if (!isDirectNumber && tokenString.startsWith("TIX:")) {
            const verification = verifyDynamicTicketToken(tokenString, ticket.id, ticket.qrSecret);
            if (!verification.isValid) {
                await prisma.ticketScan.create({
                    data: { ticketId: ticket.id, scannerStaffId: scannerUserId, gateName, isSuccess: false, failureReason: verification.reason || "INVALID_TOTP" },
                });
                return NextResponse.json({
                    success: true,
                    result: { status: "INVALID", message: verification.reason || "Cryptographic dynamic QR verification failed.", scannedAt: new Date().toISOString() },
                });
            }
        }

        const updated = await prisma.ticket.updateMany({
            where: { id: ticket.id, status: "ACTIVE" },
            data: { status: "SCANNED" },
        });

        if (updated.count === 0) {
            return NextResponse.json({
                success: true,
                result: { status: "ALREADY_SCANNED", message: "DUPLICATE ENTRY DETECTED. Ticket was just scanned at another gate.", scannedAt: new Date().toISOString() },
            });
        }

        await prisma.ticketScan.create({
            data: { ticketId: ticket.id, scannerStaffId: scannerUserId, gateName, isSuccess: true },
        });

        return NextResponse.json({
            success: true,
            result: {
                status: "VALID",
                message: "ACCESS GRANTED. Welcome to the event!",
                scannedAt: new Date().toISOString(),
                ticket: {
                    ticketNumber: ticket.ticketNumber,
                    attendeeName: ticket.attendeeName || "Attendee",
                    attendeeEmail: ticket.attendeeEmail || "",
                    tierName: ticket.ticketTier.name,
                    seatInfo: ticket.seatInfo || undefined,
                    eventTitle: ticket.event.title,
                },
            },
        });
    } catch (error) {
        console.error("Scanner validation API error:", error);
        return NextResponse.json({ success: false, error: "Scan validation failed." }, { status: 500 });
    }
}
