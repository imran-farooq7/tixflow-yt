import { formatCurrency, formatDateTime } from "@/lib/utils";
import { AdminAuthGuard } from "@/components/admin/admin-auth-guard";
import { PlatformConfigForm } from "@/components/admin/platform-config-form";
import { getAuthenticatedUser } from "@/lib/auth";
import { getPlatformConfig } from "@/lib/platform-config";
import { prisma } from "@/lib/prisma";
import { ShieldCheck, DollarSign, TrendingUp, Activity, Layers } from "lucide-react";

export const dynamic = "force-dynamic";

interface AuditLogEntry {
    id: string;
    timestamp: string;
    reference: string;
    action: string;
    details: string;
    status: "SUCCESS" | "HOLD_LOCKED" | "ALERT";
}

export default async function AdminConsolePage() {
    const authCtx = await getAuthenticatedUser();
    if (authCtx?.dbUser.role !== "SUPER_ADMIN") return <AdminAuthGuard>{null}</AdminAuthGuard>;

    const [orderAgg, activeEventsCount, verifiedOrganizers, platformConfig, recentScans, recentOrders, recentResales] =
        await Promise.all([
            prisma.order.aggregate({ where: { status: "COMPLETED" }, _sum: { totalAmount: true, serviceFee: true }, _count: { _all: true } }),
            prisma.event.count({ where: { status: "PUBLISHED" } }),
            prisma.user.count({ where: { role: "ORGANIZER" } }),
            getPlatformConfig(),
            prisma.ticketScan.findMany({ take: 10, orderBy: { scannedAt: "desc" }, include: { ticket: { include: { event: true } } } }),
            prisma.order.findMany({ take: 10, orderBy: { createdAt: "desc" }, include: { event: true, buyer: true } }),
            prisma.resaleListing.findMany({ take: 10, orderBy: { updatedAt: "desc" }, include: { ticket: { include: { event: true } } } }),
        ]);

    const gmv = Number(orderAgg._sum.totalAmount || 0);
    const platformRevenue = Number(orderAgg._sum.serviceFee || 0);
    const completedOrdersCount = orderAgg._count._all;

    const auditLogs: AuditLogEntry[] = [
        ...recentScans.map((scan): AuditLogEntry => ({
            id: `scan-${scan.id}`,
            timestamp: scan.scannedAt.toISOString(),
            reference: scan.ticket.ticketNumber,
            action: scan.isSuccess ? "GATE_SCANNED" : "SCAN_REJECTED",
            details: scan.isSuccess ? `Admitted at ${scan.gateName} for ${scan.ticket.event.title}` : `Rejected at ${scan.gateName}: ${scan.failureReason || "Invalid"}`,
            status: scan.isSuccess ? "SUCCESS" : "ALERT",
        })),
        ...recentOrders.map((order): AuditLogEntry => ({
            id: `ord-${order.id}`,
            timestamp: order.createdAt.toISOString(),
            reference: order.orderNumber,
            action: `ORDER_${order.status}`,
            details: `${order.buyer.email} paid ${formatCurrency(Number(order.totalAmount))} for ${order.event.title}`,
            status: order.status === "COMPLETED" ? "SUCCESS" : "HOLD_LOCKED",
        })),
        ...recentResales.map((resale): AuditLogEntry => ({
            id: `resale-${resale.id}`,
            timestamp: resale.updatedAt.toISOString(),
            reference: resale.ticket.ticketNumber,
            action: resale.isSold ? "RESALE_SOLD" : "RESALE_LISTED",
            details: `${resale.ticket.event.title} • ${formatCurrency(Number(resale.resalePrice))}`,
            status: resale.isSold ? "SUCCESS" : "HOLD_LOCKED",
        })),
    ]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 15);

    return (
        <AdminAuthGuard>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 text-purple-400 text-xs font-mono font-semibold uppercase tracking-wider">
                            <ShieldCheck className="h-4 w-4" /><span>Super Admin Console</span>
                        </div>
                        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">Platform Operations &amp; Middleware</h1>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-800 text-emerald-400 text-xs font-semibold">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /><span>PostgreSQL &amp; RBAC Active</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="p-6 rounded-2xl glass-panel border border-purple-500/30 space-y-2">
                        <div className="flex justify-between text-xs text-purple-300 font-semibold"><span>Total Platform GMV</span><DollarSign className="h-4 w-4 text-purple-400" /></div>
                        <span className="text-3xl font-black text-white block">{formatCurrency(gmv)}</span>
                        <span className="text-[11px] text-emerald-400 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> {completedOrdersCount} completed order(s)</span>
                    </div>
                    <div className="p-6 rounded-2xl glass-panel border border-emerald-500/30 space-y-2">
                        <div className="flex justify-between text-xs text-emerald-300 font-semibold"><span>Net Platform Revenue</span><DollarSign className="h-4 w-4 text-emerald-400" /></div>
                        <span className="text-3xl font-black text-emerald-400 block">{formatCurrency(platformRevenue)}</span>
                        <span className="text-[11px] text-slate-400 block">Via {platformConfig.defaultCommissionPct}% + {formatCurrency(platformConfig.fixedFeePerTicket)}</span>
                    </div>
                    <div className="p-6 rounded-2xl glass-panel border border-indigo-500/30 space-y-2">
                        <div className="flex justify-between text-xs text-indigo-300 font-semibold"><span>Live Marketplace Events</span><Layers className="h-4 w-4 text-indigo-400" /></div>
                        <span className="text-3xl font-black text-white block">{activeEventsCount}</span>
                        <span className="text-[11px] text-slate-400 block">Published across marketplace</span>
                    </div>
                    <div className="p-6 rounded-2xl glass-panel border border-pink-500/30 space-y-2">
                        <div className="flex justify-between text-xs text-pink-300 font-semibold"><span>Registered Organizers</span><ShieldCheck className="h-4 w-4 text-pink-400" /></div>
                        <span className="text-3xl font-black text-white block">{verifiedOrganizers}</span>
                        <span className="text-[11px] text-emerald-400 block">Active event host accounts</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <PlatformConfigForm initialConfig={platformConfig} />

                    <div className="lg:col-span-2 p-6 rounded-3xl glass-panel border border-slate-800 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-2"><Activity className="h-5 w-5 text-indigo-400" /><h3 className="font-bold text-white text-base">Real-Time Ticket Lifecycle Audit Logs</h3></div>
                            <span className="text-xs text-slate-500 font-mono">PostgreSQL Live Stream</span>
                        </div>

                        {auditLogs.length === 0 ? (
                            <div className="p-8 text-center text-slate-500 text-xs"><Activity className="h-8 w-8 mx-auto mb-2" /><p>No Audit Logs Yet</p></div>
                        ) : (
                            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                                {auditLogs.map((log) => (
                                    <div key={log.id} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5 text-xs">
                                        <div className="flex justify-between items-center">
                                            <span className="font-mono text-purple-300 font-bold">{log.reference}</span>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${log.status === "SUCCESS" ? "bg-emerald-950 text-emerald-400" : log.status === "HOLD_LOCKED" ? "bg-purple-950 text-purple-300" : "bg-rose-950 text-rose-400"}`}>{log.action}</span>
                                        </div>
                                        <p className="text-slate-300">{log.details}</p>
                                        <span className="text-[10px] text-slate-500 font-mono block">{formatDateTime(log.timestamp).full}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AdminAuthGuard>
    );
}
