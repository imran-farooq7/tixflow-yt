import Link from "next/link";
import Image from "next/image";
import {
  Search,
  Sparkles,
  Ticket,
  Calendar,
  MapPin,
  ShieldCheck,
  Clock,
  ArrowRight,
  TrendingUp,
  Zap,
  Lock,
  Repeat
} from "lucide-react";
import { getPublishedEvents } from "@/lib/db-queries";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await getPublishedEvents();
  const featuredEvent = events[0] || null;
  const trendingEvents = events.slice(1);

  const categories = [
    { name: "Music & Concerts", icon: "🎵", color: "from-purple-500/20 to-indigo-500/20 border-purple-500/30" },
    { name: "Technology & AI", icon: "🤖", color: "from-blue-500/20 to-cyan-500/20 border-blue-500/30" },
    { name: "Sports & Fitness", icon: "⚽", color: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30" },
    { name: "Arts & Theatre", icon: "🎭", color: "from-amber-500/20 to-orange-500/20 border-amber-500/30" },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 border-b border-slate-800/80 bg-gradient-to-b from-purple-950/20 via-slate-950 to-slate-950">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-purple-600/15 blur-[120px] rounded-full pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-purple-500/10 border border-purple-500/30 text-purple-300 mb-6 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-purple-400" />
            <span>Next.js 16 • Supabase BaaS & Auth • Dynamic Anti-Scalp QR</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1]">
            The High-Performance <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-purple-400 via-indigo-300 to-pink-400 bg-clip-text text-transparent">
              Events & Ticketing
            </span>{" "}
            Marketplace
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Discover premier concerts, conferences, and sports. Powered by zero-oversell distributed inventory locks, dynamic rotating QR tickets, and verified P2P resale.
          </p>

          {/* Search Bar Form */}
          <div className="mt-10 max-w-3xl mx-auto">
            <form action="/events" method="GET" className="p-2 rounded-2xl glass-panel shadow-2xl flex flex-col sm:flex-row gap-2 border border-purple-500/20">
              <div className="flex-1 flex items-center gap-3 px-4 py-2.5 bg-slate-900/80 rounded-xl border border-slate-800 focus-within:border-purple-500 transition-colors">
                <Search className="h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search events, artists, venues, or cities..."
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  name="category"
                  className="px-4 py-2.5 bg-slate-900/80 rounded-xl border border-slate-800 text-sm text-slate-300 focus:outline-none focus:border-purple-500 cursor-pointer"
                >
                  <option value="">All Categories</option>
                  <option value="Music & Concerts">Music & Concerts</option>
                  <option value="Technology & AI">Technology & AI</option>
                  <option value="Sports & Fitness">Sports & Fitness</option>
                  <option value="Arts & Theatre">Arts & Theatre</option>
                </select>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 whitespace-nowrap"
                >
                  <span>Explore</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Quick Category Chips */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Popular:</span>
            {categories.map((c) => (
              <Link
                key={c.name}
                href={`/events?category=${encodeURIComponent(c.name)}`}
                className="px-3 py-1 rounded-full text-xs bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-purple-500/50 transition-colors"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Event Spotlight */}
      {featuredEvent && (
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="h-3 w-3 rounded-full bg-purple-500 animate-pulse" />
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Featured Experience</h2>
            </div>
            <Link href="/events" className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-1">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="relative rounded-3xl overflow-hidden glass-panel border border-purple-500/30 shadow-2xl group">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
              <div className="lg:col-span-7 relative h-72 sm:h-96 lg:h-auto min-h-[300px]">
                <Image
                  src={featuredEvent.bannerUrl}
                  alt={featuredEvent.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-slate-950 via-slate-950/40 to-transparent" />
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-600/90 text-white backdrop-blur shadow-md">
                    {featuredEvent.category}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs text-purple-300 font-medium">
                    <Calendar className="h-4 w-4 text-purple-400" />
                    <span>{formatDateTime(featuredEvent.startDateTime).full}</span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
                    {featuredEvent.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-400 line-clamp-3 leading-relaxed">
                    {featuredEvent.description}
                  </p>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <MapPin className="h-4 w-4 text-purple-400 shrink-0" />
                    <span>{featuredEvent.venueName} • {featuredEvent.city}, {featuredEvent.state}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Tickets Starting From</span>
                    <span className="text-2xl font-black text-white">
                      {formatCurrency(featuredEvent.startingPrice || 0)}
                    </span>
                  </div>

                  <Link
                    href={`/events/${featuredEvent.slug}`}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-transform active:scale-95"
                  >
                    <span>Get Tickets</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Trending Events Grid */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full border-t border-slate-800/60">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Trending Events</h2>
            <p className="text-xs text-slate-400 mt-1">Discover what&apos;s happening this week across the country</p>
          </div>
          <Link href="/events" className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-1">
            Browse All ({events.length}) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {trendingEvents.length === 0 ? (
          <div className="text-center py-12 rounded-2xl glass-panel border border-slate-800">
            <Ticket className="h-8 w-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm text-slate-400 font-medium">Explore more upcoming events in the catalog</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trendingEvents.map((evt) => {
              const dt = formatDateTime(evt.startDateTime);
              return (
                <Link
                  key={evt.id}
                  href={`/events/${evt.slug}`}
                  className="group rounded-2xl overflow-hidden glass-panel border border-slate-800/80 hover:border-purple-500/40 transition-all duration-300 flex flex-col hover:-translate-y-1 shadow-lg"
                >
                  <div className="relative h-48 w-full overflow-hidden">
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
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-purple-400 font-semibold uppercase tracking-wider font-mono">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{dt.date}</span>
                      </div>
                      <h4 className="font-bold text-white text-base group-hover:text-purple-300 transition-colors line-clamp-1">
                        {evt.title}
                      </h4>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {evt.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                        <span className="truncate max-w-[140px]">{evt.city}</span>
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
      </section>

      {/* 4 Pillars Architecture */}
      <section className="py-16 border-t border-slate-800/80 bg-slate-950/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Engineered for Zero Failure
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              Next-generation middleware designed to eliminate ticket bots, double bookings, and scalping.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-purple-950/60 border border-purple-800/40 flex items-center justify-center text-purple-400">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-white text-sm">Redis Hold Engine</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Atomic 10-minute hold reservation with zero double-booking during massive flash sales.
              </p>
            </div>

            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-950/60 border border-emerald-800/40 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-white text-sm">Dynamic TOTP QR</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Rotating cryptographic QR codes updating every 20 seconds to prevent screenshot fraud.
              </p>
            </div>

            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-950/60 border border-indigo-800/40 flex items-center justify-center text-indigo-400">
                <Repeat className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-white text-sm">110% Resale Cap</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Anti-gouging peer-to-peer ticket resale with automated barcode voiding and reissuance.
              </p>
            </div>

            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-pink-950/60 border border-pink-800/40 flex items-center justify-center text-pink-400">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-white text-sm">Stripe Split Payouts</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Direct organizer payouts with automated platform fee commission retention.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
