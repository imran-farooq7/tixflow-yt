export type UserRole = 'BUYER' | 'ORGANIZER' | 'SCANNER_STAFF' | 'SUPER_ADMIN';

export type EventCategory =
    | 'Music & Concerts'
    | 'Technology & AI'
    | 'Sports & Fitness'
    | 'Nightlife & Parties'
    | 'Arts & Theatre'
    | 'Food & Drinks'
    | 'Business & Networking';

export interface UserProfile {
    id: string;
    email: string;
    name: string;
    phone?: string;
    avatarUrl?: string;
    role: UserRole;
    stripeCustomerId?: string;
    stripeConnectId?: string;
    isStripePayoutsEnabled: boolean;
    createdAt: string;
}

export interface TicketTierData {
    id: string;
    eventId: string;
    name: string;
    description?: string;
    price: number;
    totalCapacity: number;
    availableCapacity: number;
    minPerOrder: number;
    maxPerOrder: number;
    salesStartDate: string;
    salesEndDate: string;
    isPublic: boolean;
    accessCode?: string;
    perks?: string[];
}

export interface EventData {
    id: string;
    organizerId: string;
    organizerName?: string;
    organizerAvatar?: string;
    title: string;
    slug: string;
    description: string;
    category: EventCategory | string;
    tags: string[];
    bannerUrl: string;
    galleryUrls?: string[];
    venueName: string;
    venueAddress: string;
    city: string;
    state?: string;
    country: string;
    latitude?: number;
    longitude?: number;
    isOnline: boolean;
    onlineStreamUrl?: string;
    startDateTime: string;
    endDateTime: string;
    status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';
    platformFeePercent: number;
    platformFeeFixed: number;
    ticketTiers: TicketTierData[];
    startingPrice?: number;
    resaleAvailable?: boolean;
}

export interface TicketReservationItem {
    tierId: string;
    tierName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

export interface ReservationHold {
    reservationToken: string;
    eventId: string;
    items: TicketReservationItem[];
    subtotal: number;
    serviceFee: number;
    processingFee: number;
    totalAmount: number;
    createdAt: number; // timestamp ms
    expiresAt: number; // timestamp ms
}

export interface TicketData {
    id: string;
    ticketNumber: string;
    orderId: string;
    eventId: string;
    eventTitle: string;
    eventBannerUrl: string;
    venueName: string;
    venueAddress: string;
    city: string;
    startDateTime: string;
    ticketTierId: string;
    ticketTierName: string;
    ownerId: string;
    ownerName: string;
    ownerEmail: string;
    status: 'ACTIVE' | 'TRANSFERRED' | 'LISTED_FOR_RESALE' | 'RESOLD' | 'SCANNED' | 'REFUNDED' | 'VOID';
    qrSecret: string;
    seatInfo?: string;
    attendeeName: string;
    attendeeEmail: string;
    pricePaid: number;
    canResell: boolean;
    maxResalePrice: number;
    resaleListingId?: string;
    resalePrice?: number;
}

export interface ResaleListingData {
    id: string;
    ticketId: string;
    ticketNumber: string;
    eventId: string;
    eventTitle: string;
    eventBannerUrl: string;
    eventDateTime: string;
    venueName: string;
    city: string;
    tierName: string;
    seatInfo?: string;
    sellerId: string;
    sellerName: string;
    originalPrice: number;
    resalePrice: number;
    maxAllowedPrice: number;
    isSold: boolean;
    createdAt: string;
}

export interface OrderSummary {
    id: string;
    orderNumber: string;
    buyerId: string;
    buyerName: string;
    buyerEmail: string;
    eventId: string;
    eventTitle: string;
    eventBannerUrl: string;
    eventDateTime: string;
    venueName: string;
    city: string;
    status: 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';
    subtotal: number;
    serviceFee: number;
    processingFee: number;
    totalAmount: number;
    items: {
        tierId: string;
        tierName: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
    }[];
    ticketIds: string[];
    createdAt: string;
}

export interface GateScanResult {
    status: 'VALID' | 'ALREADY_SCANNED' | 'INVALID' | 'REVOKED';
    message: string;
    scannedAt: string;
    ticket?: {
        ticketNumber: string;
        attendeeName: string;
        attendeeEmail: string;
        tierName: string;
        seatInfo?: string;
        eventTitle: string;
    };
    previousScan?: {
        scannedAt: string;
        gateName: string;
        scannerName: string;
    };
}
