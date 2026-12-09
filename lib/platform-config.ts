import { prisma } from "@/lib/prisma";

export interface PlatformSettingsData {
    defaultCommissionPct: number;
    fixedFeePerTicket: number;
    resalePriceCapPct: number;
    holdLockMinutes: number;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsData = {
    defaultCommissionPct: 5.0,
    fixedFeePerTicket: 1.5,
    resalePriceCapPct: 110,
    holdLockMinutes: 10,
};

export async function getPlatformConfig(): Promise<PlatformSettingsData> {
    try {
        const config = await prisma.platformConfig.upsert({
            where: { id: "global" },
            update: {},
            create: {
                id: "global",
                defaultCommissionPct: DEFAULT_PLATFORM_SETTINGS.defaultCommissionPct,
                fixedFeePerTicket: DEFAULT_PLATFORM_SETTINGS.fixedFeePerTicket,
                resalePriceCapPct: DEFAULT_PLATFORM_SETTINGS.resalePriceCapPct,
                holdLockMinutes: DEFAULT_PLATFORM_SETTINGS.holdLockMinutes,
            },
        });

        return {
            defaultCommissionPct: Number(config.defaultCommissionPct),
            fixedFeePerTicket: Number(config.fixedFeePerTicket),
            resalePriceCapPct: config.resalePriceCapPct,
            holdLockMinutes: config.holdLockMinutes,
        };
    } catch {
        return DEFAULT_PLATFORM_SETTINGS;
    }
}
