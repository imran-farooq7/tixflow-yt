import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Role, User } from "@prisma/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export interface AuthenticatedContext {
    authUser: SupabaseUser;
    dbUser: User;
}

function isConfiguredSuperAdmin(email?: string | null): boolean {
    if (!email) return false;
    const list = (process.env.SUPER_ADMIN_EMAILS || "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
    return list.includes(email.trim().toLowerCase());
}
export const getAuthenticatedUser = async (): Promise<AuthenticatedContext | null> => {
    try {
        const supabase = await createClient()
        const { data: { user: authUser }, error } = await supabase.auth.getUser()
        if (error || !authUser || !authUser.email) return null
        const normalizeEmail = authUser.email.trim().toLowerCase()
        const meta = authUser.user_metadata
        const displayName = meta.name || normalizeEmail.split("@")[0] || "User"
        // 1.lookup for user in db
        let dbUser = await prisma.user.findFirst({
            where: {
                OR: [{ id: authUser.id }, { email: { equals: normalizeEmail, mode: "insensitive" } }]
            }
        })
        const isEnvSuperAdmin = await isConfiguredSuperAdmin(normalizeEmail)
        // 2.auto syunc if not found 
        if (!dbUser) {
            const intialRole: Role = isEnvSuperAdmin ? Role.SUPER_ADMIN : meta.role === "ORGANIZER" ? Role.ORGANIZER : Role.BUYER

            dbUser = await prisma.user.create({
                data: {
                    id: authUser.id,
                    email: normalizeEmail,
                    name: displayName, role: intialRole
                }
            })
        }
        return { authUser, dbUser }
    } catch (error) {
        console.log(error, "auth error")
        return null
    }
}
export async function requireApiAuth() {
    const ctx = await getAuthenticatedUser();
    if (!ctx) {
        return {
            errorResponse: NextResponse.json(
                { success: false, error: "Authentication required. Please sign in." },
                { status: 401 }
            ),
        };
    }
    return { ctx };
}
export async function requireApiRole(allowedRoles: Role[]) {
    const result = await requireApiAuth();
    if (result.errorResponse) return result;
    if (!allowedRoles.includes(result.ctx.dbUser.role)) {
        return {
            errorResponse: NextResponse.json(
                { success: false, error: "Forbidden: You do not have permission." },
                { status: 403 }
            ),
        };
    }
    return result;
}
