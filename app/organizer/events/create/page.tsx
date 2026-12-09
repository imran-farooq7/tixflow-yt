import { EventWizardForm } from "@/components/organizer/event-wizard-form";
import { OrganizerAuthGuard } from "@/components/organizer/organizer-auth-guard";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function CreateEventPage() {
    return (
        <OrganizerAuthGuard>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="mb-6">
                    <Link href="/organizer/dashboard" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-purple-300">
                        <ArrowLeft className="h-3.5 w-3.5" /><span>Back to Organizer Hub</span>
                    </Link>
                </div>
                <div className="text-center max-w-xl mx-auto mb-8 space-y-1">
                    <h1 className="text-3xl font-extrabold text-white tracking-tight">Create &amp; Publish Event</h1>
                    <p className="text-xs text-slate-400">Configure tiers, Stripe Connect payouts, and dynamic anti-screenshot ticketing.</p>
                </div>
                <EventWizardForm />
            </div>
        </OrganizerAuthGuard>
    );
}
