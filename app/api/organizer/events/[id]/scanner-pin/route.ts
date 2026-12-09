import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import crypto from "crypto";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const auth = await requireApiRole([Role.ORGANIZER, Role.SUPER_ADMIN]);
        if (auth.errorResponse) return auth.errorResponse;
        const { dbUser } = auth.ctx;
        const { id } = await params;

        const event = await prisma.event.findUnique({ where: { id } });
        if (!event) return NextResponse.json({ success: false, error: "Event not found." }, { status: 404 });
        if (dbUser.role !== Role.SUPER_ADMIN && event.organizerId !== dbUser.id) {
            return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
        }

        const newPin = crypto.randomInt(100000, 999999).toString();
        await prisma.$transaction(async (tx) => {
            await tx.scannerStaff.updateMany({ where: { eventId: id, isActive: true }, data: { isActive: false } });
            await tx.scannerStaff.create({
                data: { eventId: id, staffName: "Main Entrance Gate Staff", accessPinCode: newPin, isActive: true },
            });
        });

        return NextResponse.json({ success: true, pin: newPin, formattedPin: `${newPin.slice(0, 3)}-${newPin.slice(3)}` });
    } catch (error) {
        console.error("Rotate scanner PIN error:", error);
        return NextResponse.json({ success: false, error: "Failed to rotate scanner PIN." }, { status: 500 });
    }
}
