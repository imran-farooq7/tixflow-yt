import Link from "next/link";
import Image from "next/image";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { OrganizerAuthGuard } from "@/components/organizer/organizer-auth-guard";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LayoutDashboard, PlusCircle, DollarSign, Ticket, Users, Calendar, ExternalLink, Key } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OrganizerDashboardPage() {
    const authCtx = await getAuthenticatedUser();
    const isAuthorized = authCtx && (authCtx.dbUser.role === "ORGANIZER" || authCtx.dbUser.role === "SUPER_ADMIN");
    if (!isAuthorized) return <OrganizerAuthGuard>{null}</OrganizerAuthGuard>;

    const isSuperAdmin = authCtx.dbUser.role === "SUPER_ADMIN";
    const eventWhere = isSuperAdmin ? {} : { organizerId: authCtx.dbUser.id };
    const [managedEvents, orderAgg, ticketStats] = await Promise.all([
        prisma.event.findMany({
            where: eventWhere,
            include: {
                ticketTiers: true,
                scanners: { where: { isActive: true }, orderBy: { createdAt: "asc" }, take: 1 },
                _count: { select: { tickets: true, } }
            }, orderBy: { createdAt: "asc" }
        }),
        prisma.order.aggregate({
            where: { status: "COMPLETED", event: eventWhere }, _sum: {
                subtotal: true, totalAmount: true
            }
        }),
        prisma.ticket.groupBy({
            by: ["status"],
            where: { event: eventWhere },
            _count: { _all: true },
        })
    ])
    const totalGrossRevenue = Number(orderAgg._sum.subtotal || 0);
    const validSoldStatuses = new Set(["ACTIVE", "SCANNED", "LISTED_FOR_RESALE", "TRANSFERRED", "RESOLD"]);
    const totalTicketsSold = ticketStats.filter((s) => validSoldStatuses.has(s.status)).reduce((sum, s) => sum + s._count._all, 0);
    const totalScanned = ticketStats.find((s) => s.status === "SCANNED")?._count._all || 0;
    const attendancePct = totalTicketsSold > 0 ? Math.round((totalScanned / totalTicketsSold) * 100) : 0;

    return (
        <OrganizerAuthGuard>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 text-purple-400 text-xs font-mono font-semibold uppercase tracking-wider">
                            <LayoutDashboard className="h-4 w-4" />
                            Organizer Portal • {isSuperAdmin ? "All Platform Events" : authCtx.dbUser.name}
                        </div>
                        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">Organizer Hub</h1>
                    </div>
                    <Link href="/organizer/events/create" className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs shadow-lg shadow-purple-600/30">
                        <PlusCircle className="h-4 w-4" /><span>Create New Event</span>
                    </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="p-6 rounded-2xl glass-panel border border-purple-500/30 space-y-2">
                        <div className="flex items-center justify-between text-xs text-purple-300 font-semibold"><span>Gross Ticket Sales</span><DollarSign className="h-4 w-4 text-purple-400" /></div>
                        <div className="text-3xl font-black text-white">{formatCurrency(totalGrossRevenue)}</div>
                        <span className="text-[10px] text-slate-500 block">Completed orders via Stripe Connect</span>
                    </div>
                    <div className="p-6 rounded-2xl glass-panel border border-indigo-500/30 space-y-2">
                        <div className="flex items-center justify-between text-xs text-indigo-300 font-semibold"><span>Total Tickets Issued</span><Ticket className="h-4 w-4 text-indigo-400" /></div>
                        <div className="text-3xl font-black text-white">{totalTicketsSold.toLocaleString()}</div>
                        <span className="text-[10px] text-slate-500 block">Across {managedEvents.length} event(s)</span>
                    </div>
                    <div className="p-6 rounded-2xl glass-panel border border-emerald-500/30 space-y-2">
                        <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold"><span>Gate Attendance Rate</span><Users className="h-4 w-4 text-emerald-400" /></div>
                        <div className="text-3xl font-black text-white">{attendancePct}%</div>
                        <span className="text-[10px] text-slate-500 block">{totalScanned.toLocaleString()} verified check-ins</span>
                    </div>
                </div>

                <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-6">
                    <div className="border-b border-slate-800 pb-4">
                        <h2 className="text-lg font-bold text-white">Your Managed Events</h2>
                        <p className="text-xs text-slate-400">Track real-time capacity, scanner PINs, and attendee rosters</p>
                    </div>

                    {managedEvents.length === 0 ? (
                        <div className="p-10 text-center space-y-3">
                            <Calendar className="h-10 w-10 text-slate-600 mx-auto" />
                            <h3 className="text-base font-bold text-white">No Managed Events Yet</h3>
                            <Link href="/organizer/events/create" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold">
                                <PlusCircle className="h-4 w-4" /><span>Create Event</span>
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {managedEvents.map((evt) => {
                                const dateTime = formatDateTime(evt.startDateTime.toISOString());
                                const totalCapacity = evt.ticketTiers.reduce((s, t) => s + t.totalCapacity, 0);
                                const totalRemaining = evt.ticketTiers.reduce((s, t) => s + t.availableCapacity, 0);
                                const totalSold = Math.max(0, totalCapacity - totalRemaining);
                                const percentSold = totalCapacity > 0 ? Math.min(100, Math.round((totalSold / totalCapacity) * 100)) : 0;
                                const activePin = evt.scanners[0]?.accessPinCode;

                                return (
                                    <div key={evt.id} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                        <div className="flex items-start gap-4">
                                            <div className="relative h-20 w-20 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700">
                                                <Image src={evt.bannerUrl} alt={evt.title} fill sizes="80px" className="object-cover" />
                                            </div>
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800">{evt.status}</span>
                                                    <span className="text-xs text-slate-400">{evt.category}</span>
                                                    {activePin && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-950 text-emerald-300 border border-emerald-800/50">
                                                            <Key className="h-2.5 w-2.5" />PIN: {activePin.slice(0, 3)}-{activePin.slice(3)}
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="font-bold text-white text-base">{evt.title}</h3>
                                                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                                                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-purple-400" />{dateTime.full}</span>
                                                    <span>{evt.venueName} • {evt.city}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                                            <div className="w-full sm:w-48 space-y-1.5">
                                                <div className="flex justify-between text-xs"><span className="text-slate-400">Capacity Sold</span><span className="font-bold text-white font-mono">{percentSold}%</span></div>
                                                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden"><div className="bg-gradient-to-r from-purple-500 to-emerald-400 h-full rounded-full" style={{ width: `${percentSold}%` }} /></div>
                                                <span className="text-[10px] text-slate-500 block">{totalSold.toLocaleString()} / {totalCapacity.toLocaleString()} sold</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Link href={`/organizer/events/${evt.id}/attendees`} className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
                                                    <Users className="h-3.5 w-3.5 text-purple-400" /><span>Attendee Roster</span>
                                                </Link>
                                                <Link href={`/events/${evt.slug}`} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"><ExternalLink className="h-4 w-4" /></Link>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </OrganizerAuthGuard>
    );
}
