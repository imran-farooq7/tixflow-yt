import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!connectionString) {
    console.error("❌ Error: DATABASE_URL or DIRECT_URL is not set.");
    process.exit(1);
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
    console.log("🌱 Starting TixFlow Database Seeding...");

    // 1. Organizers
    const organizerLumina = await prisma.user.upsert({
        where: { email: "events@luminafest.com" },
        update: {},
        create: {
            id: "user-org-lumina",
            email: "events@luminafest.com",
            name: "Lumina Entertainment Group",
            phone: "+1 (555) 987-6543",
            role: "ORGANIZER",
            stripeConnectId: "acct_1MockLuminaFest2026",
            isStripePayoutsEnabled: true,
        },
    });

    // 2. Buyer
    await prisma.user.upsert({
        where: { email: "alex.rivers@example.com" },
        update: {},
        create: {
            id: "user-buyer-alex",
            email: "alex.rivers@example.com",
            name: "Alex Rivers",
            phone: "+1 (555) 234-5678",
            role: "BUYER",
        },
    });

    // 3. Super Admin
    await prisma.user.upsert({
        where: { email: "admin@tixflow.io" },
        update: { role: "SUPER_ADMIN" },
        create: {
            id: "user-admin-root",
            email: "admin@tixflow.io",
            name: "TixFlow Platform Admin",
            role: "SUPER_ADMIN",
        },
    });

    // 4. Sample Event with Ticket Tiers & Scanner PIN
    const sampleEvent = await prisma.event.upsert({
        where: { slug: "neon-horizon-music-festival-2026" },
        update: {},
        create: {
            id: "event-neon-horizon-2026",
            organizerId: organizerLumina.id,
            title: "Neon Horizon Music Festival 2026",
            slug: "neon-horizon-music-festival-2026",
            description: "A 3-day immersive electronic and synthwave music festival with state-of-the-art visual stages and sound engineering.",
            category: "Music & Concerts",
            tags: ["Electronic", "Synthwave", "Festival", "Live"],
            bannerUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80",
            venueName: "Cyber Arena Complex",
            venueAddress: "777 Neon Boulevard",
            city: "Austin",
            state: "TX",
            country: "USA",
            startDateTime: new Date("2026-11-20T18:00:00Z"),
            endDateTime: new Date("2026-11-22T23:59:00Z"),
            status: "PUBLISHED",
            platformFeePercent: 5.0,
            platformFeeFixed: 0.99,
            ticketTiers: {
                create: [
                    {
                        name: "General Admission (Early Bird)",
                        description: "Full access to standard festival grounds and stages.",
                        price: 79.99,
                        totalCapacity: 500,
                        availableCapacity: 450,
                        salesStartDate: new Date("2026-01-01T00:00:00Z"),
                        salesEndDate: new Date("2026-11-20T17:00:00Z"),
                        isPublic: true,
                    },
                    {
                        name: "VIP Lounge Pass",
                        description: "Fast-track entrance, VIP lounge, complimentary drinks, and stage-side access.",
                        price: 189.99,
                        totalCapacity: 150,
                        availableCapacity: 120,
                        salesStartDate: new Date("2026-01-01T00:00:00Z"),
                        salesEndDate: new Date("2026-11-20T17:00:00Z"),
                        isPublic: true,
                    },
                ],
            },
            scanners: {
                create: [
                    {
                        staffName: "Gate A Staff",
                        accessPinCode: "445566",
                        isActive: true,
                    },
                ],
            },
        },
    });

    // 5. Global Platform Config
    await prisma.platformConfig.upsert({
        where: { id: "global" },
        update: {},
        create: {
            id: "global",
            defaultCommissionPct: 5.0,
            fixedFeePerTicket: 0.99,
            resalePriceCapPct: 110,
            holdLockMinutes: 10,
        },
    });

    console.log(`✅ Seed finished! Event created: ${sampleEvent.title}`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
