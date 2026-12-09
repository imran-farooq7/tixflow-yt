import { NextRequest, NextResponse } from "next/server";
import { generateDynamicTicketToken, renderQRCodeDataUrl } from "@/lib/qr";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;

        const { id } = await params;
        const { dbUser } = auth.ctx;

        const ticket = await prisma.ticket.findUnique({ where: { id } });
        if (!ticket) {
            return NextResponse.json({ success: false, error: "Ticket not found." }, { status: 404 });
        }

        const isOwner =
            ticket.ownerId === dbUser.id ||
            ticket.attendeeEmail?.toLowerCase() === dbUser.email.toLowerCase() ||
            dbUser.role === "SUPER_ADMIN";

        if (!isOwner) {
            return NextResponse.json({ success: false, error: "Forbidden: You do not own this ticket." }, { status: 403 });
        }

        if (ticket.status !== "ACTIVE") {
            return NextResponse.json(
                { success: false, error: `Dynamic QR unavailable for status: ${ticket.status}`, status: ticket.status },
                { status: 400 }
            );
        }

        const { token, expiredInSeconds, timeStep } = generateDynamicTicketToken(ticket.id, ticket.qrSecret);
        const qrDataUrl = await renderQRCodeDataUrl(token);

        return NextResponse.json({
            success: true,
            ticketId: ticket.id,
            token,
            qrDataUrl,
            expiredInSeconds,
            timeStep,
            attendeeName: ticket.attendeeName || dbUser.name,
            status: ticket.status,
        });
    } catch (error) {
        console.error("Dynamic QR error:", error);
        return NextResponse.json({ success: false, error: "Failed to generate dynamic QR token." }, { status: 500 });
    }
}
