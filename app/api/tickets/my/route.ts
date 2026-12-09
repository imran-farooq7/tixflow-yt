import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { getUserTickets } from "@/lib/db-queries";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const auth = await requireApiAuth();
        if (auth.errorResponse) return auth.errorResponse;

        const { dbUser } = auth.ctx;
        const tickets = await getUserTickets(dbUser.id, dbUser.email);

        return NextResponse.json({ success: true, tickets });
    } catch (error) {
        console.error("Error fetching user tickets:", error);
        return NextResponse.json(
            { success: false, tickets: [], error: "Failed to load tickets." },
            { status: 500 }
        );
    }
}
