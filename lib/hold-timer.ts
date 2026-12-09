import { redis } from "./redis";
import { getPlatformConfig } from "./platform-config";
import { ReservationHold, TicketReservationItem } from "./types";
import { calculatePricing } from "./utils";
import crypto from "crypto";

function holdKey(token: string) {
    return `reservation:${token}`;
}

function tierHoldKey(tierId: string, token: string) {
    return `tier_hold:${tierId}:${token}`;
}

function tierHoldSetKey(tierId: string) {
    return `tier_hold_tokens:${tierId}`;
}

export const createHoldReservation = async (eventId: string, items: { tierId: string, tierName: string, quantity: number, price: number }[], feePercent: number = 5.0, feetFixed: number = 1.5): Promise<{ success: boolean, hold?: ReservationHold, error?: string }> => {
    try {
        const platformConfig = await getPlatformConfig()
        const holdDurationSeconds = Math.max(2, platformConfig.holdLockMinutes) * 60
        const reservationToken = `hole_${crypto.randomBytes(16).toString(`hex`)}`
        const now = Date.now();
        const expiresAt = now + holdDurationSeconds * 1000;
        const resservationItems: TicketReservationItem[] = items.map((i) => ({
            tierId: i.tierId,
            tierName: i.tierName,
            quantity: i.quantity,
            unitPrice: i.price,
            totalPrice: Number(Number(i.price * i.quantity).toFixed(2))
        }))
        const pricing = calculatePricing(items.map((i) => ({ price: i.price, quantity: i.quantity })), feePercent, feetFixed)
        const holdData: ReservationHold = {
            eventId,
            reservationToken,
            subtotal: pricing
                .subtotal,
            serviceFee: pricing.serviceFee,
            processingFee: pricing.processingFee,
            items: resservationItems,
            expiresAt,
            totalAmount: pricing.totalAmount,
            createdAt: now,

        }
        await redis.set(holdKey(reservationToken), JSON.stringify(holdData), "EX", holdDurationSeconds)
        for (const item of items) {
            await redis.set(tierHoldKey(item.tierId, reservationToken), String(item.quantity), "EX", holdDurationSeconds);
            await redis.sadd(tierHoldSetKey(item.tierId), reservationToken)
        }
        return { success: true, hold: holdData }
    } catch (error) {
        console.error(error, "from creat hold reservation")
        return { success: false, error: "Failed to create hold reservation" }
    }
}
export const getActiveTiersHold = async (tierId: string): Promise<number> => {
    try {
        const tokens = await redis.smembers(tierHoldSetKey(tierId));
        if (!tokens || tokens.length === 0) return 0
        const keys = tokens.map(token => tierHoldKey(tierId, token))
        const values = await redis.mget(...keys)
        let activeTotal = 0
        const expiredTokens: string[] = []
        values.forEach((v, i) => {
            if (v === null || v === undefined) {
                expiredTokens.push(tokens[i]);
            } else {
                const qty = parseInt(v, 10)
                if (!Number.isNaN(qty) && qty > 0) activeTotal += qty
            }

        })
        if (expiredTokens.length > 0) {
            await redis.srem(tierHoldSetKey(tierId), ...expiredTokens)

        } return activeTotal
    } catch (error) {
        console.error(error, "from get active tiers hold")
        return 0
    }
}
export async function getHoldReservation(token: string): Promise<ReservationHold | null> {
    try {
        const data = await redis.get(holdKey(token));
        if (!data) return null;
        const parsed: ReservationHold = JSON.parse(data);
        if (Date.now() > parsed.expiresAt) {
            await releaseHoldReservation(token, parsed);
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

export async function releaseHoldReservation(token: string, knownHold?: ReservationHold | null): Promise<boolean> {
    try {
        const hold = knownHold ?? (await getHoldReservation(token));
        if (hold) {
            for (const item of hold.items) {
                await redis.del(tierHoldKey(item.tierId, token));
                await redis.srem(tierHoldSetKey(item.tierId), token);
            }
        }
        await redis.del(holdKey(token));
        return true;
    } catch {
        return false;
    }
}

export async function commitHoldReservation(token: string): Promise<ReservationHold | null> {
    const hold = await getHoldReservation(token);
    if (!hold) return null;
    await releaseHoldReservation(token, hold);
    return hold;
}
