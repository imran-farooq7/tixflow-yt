import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { OrganizerAuthGuard } from "@/components/organizer/organizer-auth-guard";
import { ScannerPinCard } from "@/components/organizer/scanner-pin-card";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Users, Download, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EventAttendeesPage({ params }: { params: Promise<{ id: string }> }) {
    const authCtx = await getAuthenticatedUser();
    const isAuthorized = authCtx && (authCtx.dbUser.role === "ORGANIZER" || authCtx.dbUser.role === "SUPER_ADMIN");
    if (!isAuthorized) return <OrganizerAuthGuard>{null}</OrganizerAuthGuard>;

    const { id } = await params;
    const event = await prisma.event.findUnique({
        where: { id },
        include: {
            tickets: { include: { ticketTier: true, owner: true }, orderBy: { createdAt: "desc" } },
            scanners: { where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 1 },
        },
    });

    if (!event || (authCtx.dbUser.role !== "SUPER_ADMIN" && event.organizerId !== authCtx.dbUser.id)) {
        return (
            <OrganizerAuthGuard>
                <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
                    <Link href="/organizer/dashboard" className="inline-flex items-center gap-1.5 text-xs text-slate-400"><ArrowLeft className="h-3.5 w-3.5" /><span>Back</span></Link>
                    <div className="p-12 text-center rounded-3xl glass-panel border border-slate-800"><h2 className="text-xl font-bold text-white">Event Not Found</h2></div>
                </div>
            </OrganizerAuthGuard>
        );
    }

    const tickets = event.tickets.map((t) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        attendeeName: t.attendeeName || t.owner?.name || "Attendee",
        attendeeEmail: t.attendeeEmail || t.owner?.email || "",
        ticketTierName: t.ticketTier.name,
        pricePaid: Number(t.ticketTier.price),
        status: t.status,
    }));

    const activePin = event.scanners[0]?.accessPinCode || null;
    const scannedCount = tickets.filter((t) => t.status === "SCANNED").length;
    const activeCount = tickets.filter((t) => t.status === "ACTIVE").length;

    return (
        <OrganizerAuthGuard>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <Link href="/organizer/dashboard" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-purple-300 mb-2">
                            <ArrowLeft className="h-3.5 w-3.5" /><span>Back to Dashboard</span>
                        </Link>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Attendee Roster • {event.title}</h1>
                    </div>
                    <a href={`/api/organizer/events/${event.id}/attendees/export`} className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-bold flex items-center gap-2 hover:bg-slate-800">
                        <Download className="h-4 w-4 text-purple-400" /><span>Export CSV</span>
                    </a>
                </div>

                <ScannerPinCard eventId={event.id} initialPin={activePin} />

                <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 rounded-2xl glass-panel border border-slate-800 text-center"><span className="text-[10px] text-slate-400 uppercase block">Total Issued</span><span className="text-2xl font-black text-white">{tickets.length}</span></div>
                    <div className="p-4 rounded-2xl glass-panel border border-emerald-500/20 text-center"><span className="text-[10px] text-emerald-400 uppercase block">Checked In</span><span className="text-2xl font-black text-emerald-400">{scannedCount}</span></div>
                    <div className="p-4 rounded-2xl glass-panel border border-purple-500/20 text-center"><span className="text-[10px] text-purple-400 uppercase block">Pending Arrival</span><span className="text-2xl font-black text-purple-300">{activeCount}</span></div>
                </div>

                <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-4">
                    <h3 className="font-bold text-white text-base border-b border-slate-800 pb-4">Registered Ticket Holders ({tickets.length})</h3>
                    {tickets.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 text-xs"><Users className="h-8 w-8 mx-auto mb-2" /><p>No Tickets Sold Yet</p></div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                                        <th className="py-3 px-4">Attendee</th><th className="py-3 px-4">Ticket #</th><th className="py-3 px-4">Tier</th><th className="py-3 px-4">Paid</th><th className="py-3 px-4">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                    {tickets.map((t) => (
                                        <tr key={t.id} className="hover:bg-slate-900/40">
                                            <td className="py-3 px-4"><span className="font-bold text-white block">{t.attendeeName}</span><span className="text-[11px] text-slate-400">{t.attendeeEmail}</span></td>
                                            <td className="py-3 px-4 font-mono text-purple-300">{t.ticketNumber}</td>
                                            <td className="py-3 px-4 text-slate-200">{t.ticketTierName}</td>
                                            <td className="py-3 px-4 font-mono text-slate-300">{formatCurrency(t.pricePaid)}</td>
                                            <td className="py-3 px-4"><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${t.status === "ACTIVE" ? "bg-emerald-950 text-emerald-400" : t.status === "SCANNED" ? "bg-purple-950 text-purple-400" : "bg-slate-800 text-slate-400"}`}>{t.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </OrganizerAuthGuard>
    );
}
