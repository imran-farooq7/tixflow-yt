import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
    Calendar,
    MapPin,
    ShieldCheck,
    ArrowLeft,
    Repeat,
    ExternalLink
} from "lucide-react";
import { getEventBySlug, getActiveResaleListings } from "@/lib/db-queries";
import { formatDateTime, formatCurrency } from "@/lib/utils";
import { TicketTierSelector } from "@/components/events/ticket-tier-selector";

interface EventDetailPageProps {
    params: Promise<{
        slug: string;
    }>;
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
    const { slug } = await params;
    const event = await getEventBySlug(slug);

    if (!event) {
        notFound();
    }

    // Find any resale tickets for this event
    const allResale = await getActiveResaleListings();
    const resaleListings = allResale.filter((r) => r.eventId === event.id && !r.isSold);
    const dateTime = formatDateTime(event.startDateTime);

    return (
        <div className="min-h-screen pb-20">
            {/* Top Breadcrumb */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 flex items-center justify-between">
                <Link
                    href="/events"
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-purple-300 transition-colors"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to All Events</span>
                </Link>

                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-950/60 border border-purple-800/40 text-purple-300">
                    {event.category}
                </span>
            </div>

            {/* Main Banner Hero */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                <div className="relative h-[320px] sm:h-[420px] rounded-3xl overflow-hidden glass-panel border border-purple-500/20 shadow-2xl">
                    <Image
                        src={event.bannerUrl}
                        alt={event.title}
                        fill
                        priority
                        sizes="(max-width: 1280px) 100vw, 1280px"
                        className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

                    {/* Bottom Hero Overlay Info */}
                    <div className="absolute bottom-0 inset-x-0 p-6 sm:p-10 space-y-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-purple-300 font-medium">
                            <span className="flex items-center gap-1 bg-slate-950/80 backdrop-blur px-3 py-1 rounded-full border border-slate-800">
                                <Calendar className="h-3.5 w-3.5 text-purple-400" />
                                {dateTime.full}
                            </span>
                            <span className="flex items-center gap-1 bg-slate-950/80 backdrop-blur px-3 py-1 rounded-full border border-slate-800">
                                <MapPin className="h-3.5 w-3.5 text-purple-400" />
                                {event.city}, {event.state || event.country}
                            </span>
                        </div>

                        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight max-w-4xl">
                            {event.title}
                        </h1>
                    </div>
                </div>
            </div>

            {/* Main Content Layout */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left 7 Columns: Event Details & Resale */}
                <div className="lg:col-span-7 space-y-8">
                    {/* About Event */}
                    <div className="p-6 sm:p-8 rounded-2xl glass-panel border border-slate-800 space-y-4">
                        <h2 className="text-xl font-bold text-white tracking-tight">About This Event</h2>
                        <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                            {event.description}
                        </p>

                        <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-800">
                            {event.tags.map((tag: string) => (
                                <span
                                    key={tag}
                                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 text-slate-400 border border-slate-800"
                                >
                                    #{tag}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Venue & Location Card */}
                    <div className="p-6 sm:p-8 rounded-2xl glass-panel border border-slate-800 space-y-4">
                        <h2 className="text-xl font-bold text-white tracking-tight">Venue & Location</h2>
                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-purple-950/60 border border-purple-800/40 flex items-center justify-center text-purple-400 shrink-0">
                                <MapPin className="h-5 w-5" />
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-bold text-white text-base">{event.venueName}</h4>
                                <p className="text-xs text-slate-400">{event.venueAddress}</p>
                                <p className="text-xs text-slate-400">{event.city}, {event.state} {event.country}</p>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs text-slate-400">
                            <span>Doors open 1 hour prior to show start</span>
                            <span className="text-purple-400 font-semibold">Venue Map Available</span>
                        </div>
                    </div>

                    {/* Organizer Card */}
                    <div className="p-6 rounded-2xl glass-panel border border-slate-800 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-full overflow-hidden relative border-2 border-purple-500/40">
                                <Image
                                    src={event.organizerAvatar || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=400&q=80"}
                                    alt={event.organizerName || "Organizer"}
                                    fill
                                    sizes="48px"
                                    className="object-cover"
                                />
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <h4 className="font-bold text-white text-sm">{event.organizerName}</h4>
                                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                                </div>
                                <p className="text-xs text-slate-400">Verified Event Organizer • Stripe Connect</p>
                            </div>
                        </div>

                        <span className="text-xs text-purple-400 font-medium px-3 py-1.5 rounded-lg bg-purple-950/40 border border-purple-800/40">
                            Official Host
                        </span>
                    </div>

                    {/* Verified Resale Section */}
                    {resaleListings.length > 0 && (
                        <div className="p-6 rounded-2xl glass-panel border border-indigo-500/30 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                <div className="flex items-center gap-2">
                                    <Repeat className="h-5 w-5 text-indigo-400" />
                                    <h3 className="font-bold text-white text-base">Verified Peer-to-Peer Resale</h3>
                                </div>
                                <span className="text-xs text-indigo-300 font-medium bg-indigo-950/60 px-2.5 py-1 rounded-full border border-indigo-800/40">
                                    {resaleListings.length} Available
                                </span>
                            </div>

                            <div className="space-y-3">
                                {resaleListings.map((resale) => (
                                    <div
                                        key={resale.id}
                                        className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-sm text-white">{resale.tierName}</span>
                                                <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded">
                                                    Capped Resale
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-400 mt-0.5">Listed by verified fan: {resale.sellerName}</p>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 border-slate-800 pt-2 sm:pt-0">
                                            <div className="text-right">
                                                <span className="text-base font-black text-white">{formatCurrency(resale.resalePrice)}</span>
                                                <span className="text-[10px] text-slate-500 line-through block">Orig. {formatCurrency(resale.originalPrice)}</span>
                                            </div>

                                            <Link
                                                href={`/checkout?resaleId=${resale.id}`}
                                                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/30"
                                            >
                                                Buy Resale
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right 5 Columns: Sticky Ticket Selection Matrix */}
                <div className="lg:col-span-5">
                    <div className="sticky top-24">
                        <TicketTierSelector
                            eventId={event.id}
                            eventTitle={event.title}
                            tiers={event.ticketTiers}
                            platformFeePercent={event.platformFeePercent}
                            platformFeeFixed={event.platformFeeFixed}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
