import { getHoldReservation } from "@/lib/hold-timer";
import { CheckoutForm } from "@/components/checkout-form";
import { ReservationHold, ResaleListingData, EventData } from "@/lib/types";
import { prisma } from "@/lib/prisma";

interface CheckoutPageProps {
    searchParams: Promise<{ token?: string; resaleId?: string }>;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
    const params = await searchParams;
    const { token, resaleId } = params;

    let initialHold: ReservationHold | null = null;
    let resaleItem: ResaleListingData | null = null;
    let event: EventData | null = null;

    if (token) {
        const holdData = await getHoldReservation(token);
        if (holdData) {
            initialHold = holdData;
            const dbEvent = await prisma.event.findUnique({
                where: { id: holdData.eventId },
                include: { ticketTiers: true },
            });
            if (dbEvent) {
                event = {
                    id: dbEvent.id,
                    organizerId: dbEvent.organizerId,
                    title: dbEvent.title,
                    slug: dbEvent.slug,
                    description: dbEvent.description,
                    category: dbEvent.category,
                    tags: dbEvent.tags,
                    bannerUrl: dbEvent.bannerUrl,
                    galleryUrls: dbEvent.galleryUrls,
                    venueName: dbEvent.venueName,
                    venueAddress: dbEvent.venueAddress,
                    city: dbEvent.city,
                    state: dbEvent.state || undefined,
                    country: dbEvent.country,
                    isOnline: dbEvent.isOnline,
                    startDateTime: dbEvent.startDateTime.toISOString(),
                    endDateTime: dbEvent.endDateTime.toISOString(),
                    status: dbEvent.status as any,
                    platformFeePercent: Number(dbEvent.platformFeePercent),
                    platformFeeFixed: Number(dbEvent.platformFeeFixed),
                    startingPrice: dbEvent.ticketTiers.length > 0 ? Math.min(...dbEvent.ticketTiers.map((t) => Number(t.price))) : 0,
                    organizerName: "Verified Host",
                    resaleAvailable: true,
                    ticketTiers: dbEvent.ticketTiers.map((t) => ({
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
            }
        }
    } else if (resaleId) {
        const itemData = await prisma.resaleListing.findUnique({
            where: { id: resaleId },
            include: { ticket: { include: { event: true, ticketTier: true, owner: true } } },
        });
        if (itemData && !itemData.isSold) {
            resaleItem = {
                id: itemData.id,
                ticketId: itemData.ticketId,
                ticketNumber: itemData.ticket.ticketNumber,
                eventId: itemData.ticket.eventId,
                eventTitle: itemData.ticket.event.title,
                eventBannerUrl: itemData.ticket.event.bannerUrl,
                eventDateTime: itemData.ticket.event.startDateTime.toISOString(),
                venueName: itemData.ticket.event.venueName,
                city: itemData.ticket.event.city,
                tierName: itemData.ticket.ticketTier.name,
                originalPrice: Number(itemData.originalPrice),
                resalePrice: Number(itemData.resalePrice),
                maxAllowedPrice: Number(itemData.maxAllowedPrice),
                sellerId: itemData.sellerId,
                sellerName: itemData.ticket.owner.name || "Verified Fan",
                isSold: itemData.isSold,
                createdAt: itemData.createdAt.toISOString(),
            };
        }
    }

    return (
        <div className="min-h-screen pb-16">
            <CheckoutForm initialHold={initialHold} resaleItem={resaleItem} event={event} />
        </div>
    );
}
