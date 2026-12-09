import Link from "next/link";
import Image from "next/image";
import { getActiveResaleListings } from "@/lib/db-queries";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Repeat, Calendar, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ResaleMarketplacePage() {
    const activeResale = await getActiveResaleListings();

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="mb-10 space-y-3 text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
                    <Repeat className="h-3.5 w-3.5" />
                    <span>100% Guaranteed Authentic • Anti-Scalping Capped</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">Verified Peer-to-Peer Resale</h1>
                <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                    Buy and sell tickets safely directly with fellow fans. All resale listings are capped at max 110% of face value.
                </p>
            </div>

            {activeResale.length === 0 ? (
                <div className="p-12 text-center rounded-3xl glass-panel border border-slate-800 space-y-4">
                    <Repeat className="h-12 w-12 text-slate-600 mx-auto" />
                    <h3 className="text-xl font-bold text-white">No Resale Listings Active</h3>
                    <Link href="/events" className="inline-block px-6 py-3 rounded-xl bg-purple-600 text-white font-bold text-xs">
                        Browse Primary Events
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {activeResale.map((resale) => {
                        const dateTime = formatDateTime(resale.eventDateTime);
                        const isDiscounted = resale.resalePrice < resale.originalPrice;

                        return (
                            <div key={resale.id} className="rounded-2xl overflow-hidden glass-panel border border-indigo-500/30 flex flex-col justify-between shadow-xl">
                                <div>
                                    <div className="relative h-44 w-full bg-slate-900 overflow-hidden">
                                        <Image src={resale.eventBannerUrl} alt={resale.eventTitle} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                                        <div className="absolute top-3 left-3">
                                            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-indigo-950/90 text-indigo-300 border border-indigo-500/40">
                                                Verified Resale
                                            </span>
                                        </div>
                                        {isDiscounted && (
                                            <div className="absolute top-3 right-3">
                                                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-950/90 text-emerald-300 border border-emerald-500/40">
                                                    Under Face Value
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="p-5 space-y-3">
                                        <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-medium">
                                            <Calendar className="h-3.5 w-3.5" />
                                            <span>{dateTime.full}</span>
                                        </div>
                                        <h3 className="font-bold text-lg text-white line-clamp-1">{resale.eventTitle}</h3>
                                        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1 text-xs">
                                            <div className="flex justify-between"><span className="text-slate-400">Tier</span><span className="font-bold text-white">{resale.tierName}</span></div>
                                            <div className="flex justify-between"><span className="text-slate-400">Seller</span><span className="text-slate-300">{resale.sellerName}</span></div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-5 pt-0">
                                    <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/20 flex items-center justify-between">
                                        <div>
                                            <span className="text-[10px] text-slate-400 uppercase block">Resale Price</span>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-xl font-black text-white">{formatCurrency(resale.resalePrice)}</span>
                                                <span className="text-xs text-slate-500 line-through">Orig: {formatCurrency(resale.originalPrice)}</span>
                                            </div>
                                        </div>

                                        <Link
                                            href={`/checkout?resaleId=${resale.id}`}
                                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5"
                                        >
                                            <span>Buy Resale</span>
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
