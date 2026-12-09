import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { z } from "zod";

const onboardSchema = z.object({
    orgName: z.string().trim().min(2, "Organization name must be at least 2 characters.").max(100),
});

export async function POST(req: NextRequest) {
    try {
        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;

        const body = await req.json();
        const parsed = onboardSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.issues[0]?.message || "Invalid input." },
                { status: 400 }
            );
        }

        const { dbUser } = auth.ctx;
        const nextRole = dbUser.role === Role.SUPER_ADMIN ? Role.SUPER_ADMIN : Role.ORGANIZER;

        const updatedUser = await prisma.user.update({
            where: { id: dbUser.id },
            data: { name: parsed.data.orgName, role: nextRole, isStripePayoutsEnabled: true },
        });

        return NextResponse.json({
            success: true,
            user: {
                id: updatedUser.id,
                email: updatedUser.email,
                name: updatedUser.name,
                phone: updatedUser.phone || undefined,
                avatarUrl: updatedUser.avatarUrl || undefined,
                role: updatedUser.role,
                stripeConnectId: updatedUser.stripeConnectId || undefined,
                isStripePayoutsEnabled: updatedUser.isStripePayoutsEnabled,
                createdAt: updatedUser.createdAt.toISOString(),
            },
        });
    } catch (error) {
        console.error("Organizer onboarding error:", error);
        return NextResponse.json({ success: false, error: "Failed to complete organizer onboarding." }, { status: 500 });
    }
}
