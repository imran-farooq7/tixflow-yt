import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { getPlatformConfig } from "@/lib/platform-config";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { z } from "zod";

const updateConfigSchema = z.object({
    defaultCommissionPct: z.coerce.number().min(0).max(30),
    fixedFeePerTicket: z.coerce.number().min(0).max(50),
    resalePriceCapPct: z.coerce.number().int().min(100).max(200),
    holdLockMinutes: z.coerce.number().int().min(2).max(30),
});

export async function GET() {
    const auth = await requireApiRole([Role.SUPER_ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const config = await getPlatformConfig();
    return NextResponse.json({ success: true, config });
}

export async function PATCH(req: NextRequest) {
    try {
        const auth = await requireApiRole([Role.SUPER_ADMIN]);
        if (auth.errorResponse) return auth.errorResponse;

        const body = await req.json();
        const parsed = updateConfigSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid values." }, { status: 400 });
        }

        const updated = await prisma.platformConfig.upsert({
            where: { id: "global" },
            update: { ...parsed.data },
            create: { id: "global", ...parsed.data },
        });

        return NextResponse.json({
            success: true,
            message: "Platform middleware rules saved successfully.",
            config: {
                defaultCommissionPct: Number(updated.defaultCommissionPct),
                fixedFeePerTicket: Number(updated.fixedFeePerTicket),
                resalePriceCapPct: updated.resalePriceCapPct,
                holdLockMinutes: updated.holdLockMinutes,
            },
        });
    } catch (error) {
        console.error("Failed to update platform config:", error);
        return NextResponse.json({ success: false, error: "Could not save platform settings." }, { status: 500 });
    }
}
