import { MyTicketsView } from "@/components/tickets/my-tickets-view";
import { getAuthenticatedUser } from "@/lib/auth";
import { getUserTickets } from "@/lib/db-queries";
import { TicketData } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MyTicketsPage() {
    let initialTickets: TicketData[] = [];
    const authCtx = await getAuthenticatedUser();
    if (authCtx) {
        initialTickets = await getUserTickets(authCtx.dbUser.id, authCtx.dbUser.email);
    }
    return (
        <div className="min-h-screen pb-16">
            <MyTicketsView initialTickets={initialTickets} />
        </div>
    );
}
