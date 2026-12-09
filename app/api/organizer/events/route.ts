import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { getPlatformConfig } from "@/lib/platform-config";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { z } from "zod";
import crypto from "crypto";

const tierInputSchema = z.object({
    name: z.string().trim().min(1, "Tier name is required.").max(100),
    price: z.coerce.number().min(0).max(100000),
    totalCapacity: z.coerce.number().int().min(1).max(500000),
    description: z.string().trim().max(500).optional(),
    perks: z.string().trim().max(500).optional(),
});

const createEventSchema = z.object({
    title: z.string().trim().min(3).max(160),
    category: z.string().trim().min(2).max(60),
    description: z.string().trim().min(10).max(5000),
    venueName: z.string().trim().min(2).max(150),
    venueAddress: z.string().trim().min(2).max(250),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().max(50).optional(),
    country: z.string().trim().max(60).default("USA"),
    startDateTime: z.string().min(1),
    endDateTime: z.string().optional(),
    bannerUrl: z.string().trim().url("Valid banner image URL is required."),
    tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
    tiers: z.array(tierInputSchema).min(1).max(15),
});

function slugify(input: string): string {
    return input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export async function POST(req: NextRequest) {
    try {
        const auth = await requireApiRole([Role.ORGANIZER, Role.SUPER_ADMIN]);
        if (auth.errorResponse) return auth.errorResponse;
        const { dbUser } = auth.ctx;

        const body = await req.json();
        const parsed = createEventSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid event details." }, { status: 400 });
        }

        const data = parsed.data;
        const startDate = new Date(data.startDateTime);
        const endDate = data.endDateTime ? new Date(data.endDateTime) : new Date(startDate.getTime() + 4 * 60 * 60 * 1000);
        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
            return NextResponse.json({ success: false, error: "Invalid start/end date." }, { status: 400 });
        }

        const platformConfig = await getPlatformConfig();
        const slug = `${slugify(data.title) || "live-event"}-${crypto.randomBytes(2).toString("hex")}`;
        const scannerPin = crypto.randomInt(100000, 999999).toString();
        const now = new Date();

        const createdEvent = await prisma.$transaction(async (tx) => {
            return tx.event.create({
                data: {
                    organizerId: dbUser.id,
                    title: data.title,
                    slug,
                    description: data.description,
                    category: data.category,
                    tags: data.tags && data.tags.length > 0 ? data.tags : [data.category.split(" ")[0]],
                    bannerUrl: data.bannerUrl,
                    venueName: data.venueName,
                    venueAddress: data.venueAddress,
                    city: data.city,
                    state: data.state || null,
                    country: data.country || "USA",
                    startDateTime: startDate,
                    endDateTime: endDate,
                    status: "PUBLISHED",
                    platformFeePercent: platformConfig.defaultCommissionPct,
                    platformFeeFixed: platformConfig.fixedFeePerTicket,
                    ticketTiers: {
                        create: data.tiers.map((tier, idx) => ({
                            name: tier.name,
                            description: tier.description || tier.perks || null,
                            price: tier.price,
                            totalCapacity: tier.totalCapacity,
                            availableCapacity: tier.totalCapacity,
                            salesStartDate: now,
                            salesEndDate: startDate,
                            sortOrder: idx,
                        })),
                    },
                    scanners: {
                        create: { staffName: "Main Entrance Gate Staff", accessPinCode: scannerPin, isActive: true },
                    },
                },
                include: { ticketTiers: true, scanners: true },
            });
        });

        return NextResponse.json({
            success: true,
            event: { id: createdEvent.id, slug: createdEvent.slug, title: createdEvent.title, scannerPin },
        }, { status: 201 });
    } catch (error) {
        console.error("Create event error:", error);
        return NextResponse.json({ success: false, error: "Failed to publish event." }, { status: 500 });
    }
}
