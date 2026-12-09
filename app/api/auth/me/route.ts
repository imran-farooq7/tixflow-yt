import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
    const ctx = await getAuthenticatedUser();

    if (!ctx) {
        return NextResponse.json({
            authenticated: false,
            user: null,
        });
    }

    const { dbUser } = ctx;
    return NextResponse.json({
        authenticated: true,
        user: {
            id: dbUser.id,
            email: dbUser.email,
            name: dbUser.name,
            phone: dbUser.phone || undefined,
            avatarUrl: dbUser.avatarUrl || undefined,
            role: dbUser.role,
            stripeConnectId: dbUser.stripeConnectId || undefined,
            isStripePayoutsEnabled: dbUser.isStripePayoutsEnabled,
            createdAt: dbUser.createdAt.toISOString(),
        },
    });
}
