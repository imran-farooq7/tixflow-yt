import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { z } from "zod";

const syncUserSchema = z.object({
    name: z.string().trim().min(1).max(100).optional(),
    orgName: z.string().trim().min(1).max(100).optional(),
    role: z.enum(["BUYER", "ORGANIZER"]).optional(),
});

export async function POST(req: NextRequest) {
    try {
        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;

        const body = await req.json().catch(() => ({}));
        const parsed = syncUserSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        const { dbUser } = auth.ctx;
        const { name, orgName, role } = parsed.data;

        const safeRole: Role =
            dbUser.role === Role.SUPER_ADMIN
                ? Role.SUPER_ADMIN
                : role === "ORGANIZER"
                    ? Role.ORGANIZER
                    : dbUser.role;

        const displayName =
            safeRole === Role.ORGANIZER && orgName ? orgName : name || dbUser.name;

        const updated = await prisma.user.update({
            where: { id: dbUser.id },
            data: {
                name: displayName,
                role: safeRole,
            },
        });

        return NextResponse.json({
            success: true,
            user: updated,
        });
    } catch (error) {
        console.error("User sync error:", error);
        return NextResponse.json({ success: false, error: "Database sync failed." }, { status: 500 });
    }
}
