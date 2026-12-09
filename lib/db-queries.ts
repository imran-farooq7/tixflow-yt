import { prisma } from "@/lib/prisma";
import { EventData, ResaleListingData, TicketData } from "@/lib/types";

/**
 * Safely fetches published marketplace events from database.
 */
export async function getPublishedEvents(): Promise<EventData[]> {
    try {
        const events = await prisma.event.findMany({
            where: { status: "PUBLISHED" },
            include: {
                ticketTiers: true,
                organizer: true,
            },
            orderBy: { startDateTime: "asc" },
        });

        return events.map((e) => ({
            id: e.id,
            organizerId: e.organizerId,
            title: e.title,
            slug: e.slug,
            description: e.description,
            category: e.category,
            tags: e.tags,
            bannerUrl: e.bannerUrl,
            galleryUrls: e.galleryUrls,
            venueName: e.venueName,
            venueAddress: e.venueAddress,
            city: e.city,
            state: e.state || undefined,
            country: e.country,
            isOnline: e.isOnline,
            startDateTime: e.startDateTime.toISOString(),
            endDateTime: e.endDateTime.toISOString(),
            status: e.status as any,
            platformFeePercent: Number(e.platformFeePercent),
            platformFeeFixed: Number(e.platformFeeFixed),
            startingPrice: e.ticketTiers.length > 0 ? Math.min(...e.ticketTiers.map((t) => Number(t.price))) : 0,
            organizerName: e.organizer?.name || "Verified Host",
            organizerAvatar: e.organizer?.avatarUrl || undefined,
            resaleAvailable: true,
            ticketTiers: e.ticketTiers.map((t) => ({
                id: t.id,
                eventId: t.eventId,
                name: t.name,
                description: t.description || undefined,
                price: Number(t.price),
                totalCapacity: t.totalCapacity,
                availableCapacity: t.availableCapacity,
                minPerOrder: t.minPerOrder,
                maxPerOrder: t.maxPerOrder,
                salesStartDate: t.salesStartDate.toISOString(),
                salesEndDate: t.salesEndDate.toISOString(),
                isPublic: t.isPublic,
            })),
        }));
    } catch (error) {
        console.error("Failed to fetch published events:", error);
        return [];
    }
}

/**
 * Fetches an event by its unique slug.
 */
export async function getEventBySlug(slug: string): Promise<EventData | null> {
    try {
        const event = await prisma.event.findUnique({
            where: { slug },
            include: {
                ticketTiers: true,
                organizer: true,
            },
        });

        if (!event) return null;

        return {
            id: event.id,
            organizerId: event.organizerId,
            title: event.title,
            slug: event.slug,
            description: event.description,
            category: event.category,
            tags: event.tags,
            bannerUrl: event.bannerUrl,
            galleryUrls: event.galleryUrls,
            venueName: event.venueName,
            venueAddress: event.venueAddress,
            city: event.city,
            state: event.state || undefined,
            country: event.country,
            isOnline: event.isOnline,
            startDateTime: event.startDateTime.toISOString(),
            endDateTime: event.endDateTime.toISOString(),
            status: event.status as any,
            platformFeePercent: Number(event.platformFeePercent),
            platformFeeFixed: Number(event.platformFeeFixed),
            startingPrice: event.ticketTiers.length > 0 ? Math.min(...event.ticketTiers.map((t) => Number(t.price))) : 0,
            organizerName: event.organizer?.name || "Verified Host",
            organizerAvatar: event.organizer?.avatarUrl || undefined,
            resaleAvailable: true,
            ticketTiers: event.ticketTiers.map((t) => ({
                id: t.id,
                eventId: t.eventId,
                name: t.name,
                description: t.description || undefined,
                price: Number(t.price),
                totalCapacity: t.totalCapacity,
                availableCapacity: t.availableCapacity,
                minPerOrder: t.minPerOrder,
                maxPerOrder: t.maxPerOrder,
                salesStartDate: t.salesStartDate.toISOString(),
                salesEndDate: t.salesEndDate.toISOString(),
                isPublic: t.isPublic,
            })),
        };
    } catch {
        return null;
    }
}

/**
 * Fetches active resale listings from database.
 */
export async function getActiveResaleListings(): Promise<ResaleListingData[]> {
    try {
        const listings = await prisma.resaleListing.findMany({
            where: { isSold: false },
            include: {
                ticket: {
                    include: {
                        event: true,
                        ticketTier: true,
                        owner: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        return listings.map((l) => ({
            id: l.id,
            ticketId: l.ticketId,
            ticketNumber: l.ticket.ticketNumber,
            eventId: l.ticket.eventId,
            eventTitle: l.ticket.event.title,
            eventBannerUrl: l.ticket.event.bannerUrl,
            eventDateTime: l.ticket.event.startDateTime.toISOString(),
            venueName: l.ticket.event.venueName,
            city: l.ticket.event.city,
            tierName: l.ticket.ticketTier.name,
            seatInfo: l.ticket.seatInfo || undefined,
            sellerId: l.sellerId,
            sellerName: l.ticket.owner.name || "Verified Fan",
            originalPrice: Number(l.originalPrice),
            resalePrice: Number(l.resalePrice),
            maxAllowedPrice: Number(l.maxAllowedPrice),
            isSold: l.isSold,
            createdAt: l.createdAt.toISOString(),
        }));
    } catch {
        return [];
    }
}

/**
 * Fetches tickets owned by a specific user.
 */
export async function getUserTickets(userId?: string, email?: string): Promise<TicketData[]> {
    try {
        const cleanEmail = email?.trim();
        const orConditions: Record<string, unknown>[] = [];

        if (userId) orConditions.push({ ownerId: userId });
        if (cleanEmail) {
            orConditions.push({ owner: { email: { equals: cleanEmail, mode: "insensitive" } } });
            orConditions.push({ attendeeEmail: { equals: cleanEmail, mode: "insensitive" } });
        }

        if (orConditions.length === 0) return [];

        const tickets = await prisma.ticket.findMany({
            where: { OR: orConditions },
            include: {
                event: true,
                ticketTier: true,
                owner: true,
                resaleListing: true,
            },
            orderBy: { createdAt: "desc" },
        });

        return tickets.map((t) => {
            const pricePaid = Number(t.ticketTier.price);
            return {
                id: t.id,
                ticketNumber: t.ticketNumber,
                orderId: t.orderId,
                eventId: t.eventId,
                eventTitle: t.event.title,
                eventBannerUrl: t.event.bannerUrl,
                venueName: t.event.venueName,
                venueAddress: t.event.venueAddress,
                city: t.event.city,
                startDateTime: t.event.startDateTime.toISOString(),
                ticketTierId: t.ticketTierId,
                ticketTierName: t.ticketTier.name,
                ownerId: t.ownerId,
                ownerName: t.owner?.name || t.attendeeName || "Verified Attendee",
                ownerEmail: t.owner?.email || t.attendeeEmail || "",
                status: t.status as TicketData["status"],
                qrSecret: t.qrSecret,
                seatInfo: t.seatInfo || undefined,
                attendeeName: t.attendeeName || t.owner?.name || "Verified Attendee",
                attendeeEmail: t.attendeeEmail || t.owner?.email || "",
                pricePaid,
                canResell: t.status === "ACTIVE",
                maxResalePrice: Number((pricePaid * 1.1).toFixed(2)),
                resaleListingId: t.resaleListing?.id,
                resalePrice: t.resaleListing ? Number(t.resaleListing.resalePrice) : undefined,
            };
        });
    } catch (error) {
        console.error("Failed to fetch user tickets:", error);
        return [];
    }
}
