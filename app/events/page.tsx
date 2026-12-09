import Link from "next/link";
import Image from "next/image";
import {
    Search,
    Calendar,
    MapPin,
    SlidersHorizontal,
    RotateCcw,
    Ticket
} from "lucide-react";
import { getPublishedEvents } from "@/lib/db-queries";
import { formatCurrency, formatDateTime } from "@/lib/utils";

interface EventsPageProps {
    searchParams: Promise<{
        q?: string;
        category?: string;
        city?: string;
        maxPrice?: string;
        sort?: string;
    }>;
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
    const params = await searchParams
    const query = params.q || ""
    const selectedCity = params.city
    const selectedCategory = params.category
    const maxPrice = params.maxPrice ? parseFloat(params.maxPrice) : 1000
    const sort = params.sort || "popular"
    const allEvents = await getPublishedEvents()

    // Multi-faceted filter engine
    let filteredEvents = allEvents.filter((evt) => {
        const matchesQuery = !query || evt.title.toLowerCase().includes(query) || evt.description.toLowerCase().includes(query) || evt.venueName.toLowerCase().includes(query) || evt.category.toLowerCase().includes(query) || evt.city.toLowerCase().includes(query) || evt.tags.some((t: string) => t.toLowerCase().includes(query))
        const matchesCategory = !selectedCategory || evt.category === selectedCategory
        const matchesCity = !selectedCity || evt.city === selectedCity
        const matchesPrice = (evt.startingPrice || 0) <= maxPrice
        return matchesQuery && matchesCategory && matchesCity && matchesPrice
    })

    // Dynamic sorting
    if (sort === "price-low") {
        filteredEvents.sort((a, b) => (a.startingPrice || 0) - (b.startingPrice || 0))
    } else if (sort === "price-high") {
        filteredEvents.sort((a, b) => (b.startingPrice || 0) - (a.startingPrice || 0))
    } else if (sort === "date") {
        filteredEvents.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime())
    }


    const categories = [
        "Music & Concerts",
        "Technology & AI",
        "Sports & Fitness",
        "Arts & Theatre",
        "Nightlife & Parties",
    ];

    const cities = ["Austin", "San Francisco", "New York", "Chicago", "Miami", "Los Angeles"];

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="mb-8">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                    Explore Live Events
                </h1>
                <p className="text-slate-400 text-sm mt-1">
                    Showing {filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"} available across all categories
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Left Filter Sidebar */}
                <aside className="lg:col-span-1 space-y-6">
                    <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-6">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                            <div className="flex items-center gap-2 font-bold text-white text-sm">
                                <SlidersHorizontal className="h-4 w-4 text-purple-400" />
                                <span>Filters</span>
                            </div>
                            <Link href="/events" className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1">
                                <RotateCcw className="h-3 w-3" />
                                Reset
                            </Link>
                        </div>

                        <form action="/events" method="GET" className="space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">Keyword</label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                    <input
                                        type="text"
                                        name="q"
                                        defaultValue={query}
                                        placeholder="Search by keyword..."
                                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">Category</label>
                                <select
                                    name="category"
                                    defaultValue={selectedCategory}
                                    className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-500 cursor-pointer"
                                >
                                    <option value="">All Categories</option>
                                    {categories.map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">City / Location</label>
                                <select
                                    name="city"
                                    defaultValue={selectedCity}
                                    className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-500 cursor-pointer"
                                >
                                    <option value="">All Cities</option>
                                    {cities.map((city) => (
                                        <option key={city} value={city}>{city}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">Sort By</label>
                                <select
                                    name="sort"
                                    defaultValue={sort}
                                    className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-500 cursor-pointer"
                                >
                                    <option value="popular">Most Popular</option>
                                    <option value="date">Date: Upcoming Soonest</option>
                                    <option value="price-low">Price: Low to High</option>
                                    <option value="price-high">Price: High to Low</option>
                                </select>
                            </div>

                            <button
                                type="submit"
                                className="w-full h-10 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-colors shadow-md shadow-purple-600/20"
                            >
                                Apply Filters
                            </button>
                        </form>
                    </div>
                </aside>

                {/* Right Event Cards Grid */}
                <main className="lg:col-span-3">
                    {filteredEvents.length === 0 ? (
                        <div className="p-12 rounded-3xl glass-panel border border-slate-800 text-center space-y-4">
                            <Ticket className="h-12 w-12 text-slate-600 mx-auto" />
                            <h3 className="text-lg font-bold text-white">No Events Found</h3>
                            <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                No events match your selected filters. Try broadening your search or resetting all filters.
                            </p>
                            <Link
                                href="/events"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-purple-300 font-semibold"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Reset All Filters</span>
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                            {filteredEvents.map((evt) => {
                                const dt = formatDateTime(evt.startDateTime);
                                return (
                                    <Link
                                        key={evt.id}
                                        href={`/events/${evt.slug}`}
                                        className="group rounded-2xl overflow-hidden glass-panel border border-slate-800 hover:border-purple-500/40 transition-all duration-300 flex flex-col hover:-translate-y-1 shadow-lg"
                                    >
                                        <div className="relative h-44 w-full overflow-hidden">
                                            <Image
                                                src={evt.bannerUrl}
                                                alt={evt.title}
                                                fill
                                                sizes="(max-width: 768px) 100vw, 33vw"
                                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
                                            <div className="absolute top-3 left-3">
                                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-950/80 text-purple-300 border border-purple-500/30 backdrop-blur">
                                                    {evt.category}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-1.5 text-[11px] text-purple-400 font-semibold uppercase tracking-wider font-mono">
                                                    <Calendar className="h-3.5 w-3.5" />
                                                    <span>{dt.date}</span>
                                                </div>
                                                <h4 className="font-bold text-white text-sm group-hover:text-purple-300 transition-colors line-clamp-1">
                                                    {evt.title}
                                                </h4>
                                                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                                                    {evt.description}
                                                </p>
                                            </div>

                                            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                                                <div className="flex items-center gap-1 text-xs text-slate-400">
                                                    <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                                                    <span className="truncate max-w-[120px]">{evt.city}</span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-[10px] text-slate-500 block">From</span>
                                                    <span className="font-bold text-sm text-white">{formatCurrency(evt.startingPrice || 0)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
