import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

function isValidPostgresUrl(url?: string): url is string {
    if (!url) return false;
    try {
        const parsed = new URL(url.trim());
        return parsed.protocol === "postgresql:" || parsed.protocol === "postgres:";
    } catch {
        return false;
    }
}

function createPrismaClient() {
    const connectionString = isValidPostgresUrl(process.env.DATABASE_URL)
        ? process.env.DATABASE_URL.trim()
        : isValidPostgresUrl(process.env.DIRECT_URL)
            ? process.env.DIRECT_URL.trim()
            : "postgresql://postgres.placeholder:placeholder@aws-0-us-east-1.pooler.supabase.com:6543/postgres";

    const isSupabase = connectionString.includes("supabase.com");

    const pool = new Pool({
        connectionString,
        ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
        max: 10,
    });

    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
