import Redis from "ioredis";

interface MemoryEntry {
    value: string;
    expiresAt: number;
}

class FallbackCache {
    private kv = new Map<string, MemoryEntry>();
    private sets = new Map<string, Set<string>>();

    private getValid(key: string): MemoryEntry | null {
        const item = this.kv.get(key);
        if (!item) return null;
        if (Date.now() > item.expiresAt) {
            this.kv.delete(key);
            return null;
        }
        return item;
    }

    async get(key: string): Promise<string | null> {
        return this.getValid(key)?.value ?? null;
    }

    async mget(...keys: string[]): Promise<(string | null)[]> {
        return keys.map((k) => this.getValid(k)?.value ?? null);
    }

    async set(key: string, value: string, mode?: string, duration?: number): Promise<string> {
        const ttlMs = mode === "EX" && duration ? duration * 1000 : 24 * 60 * 60 * 1000;
        this.kv.set(key, { value, expiresAt: Date.now() + ttlMs });
        return "OK";
    }

    async del(...keys: string[]): Promise<number> {
        let deleted = 0;
        for (const k of keys) {
            if (this.kv.delete(k)) deleted++;
        }
        return deleted;
    }

    async sadd(key: string, ...members: string[]): Promise<number> {
        let set = this.sets.get(key);
        if (!set) {
            set = new Set<string>();
            this.sets.set(key, set);
        }
        let added = 0;
        for (const m of members) {
            if (!set.has(m)) {
                set.add(m);
                added++;
            }
        }
        return added;
    }

    async srem(key: string, ...members: string[]): Promise<number> {
        const set = this.sets.get(key);
        if (!set) return 0;
        let removed = 0;
        for (const m of members) {
            if (set.delete(m)) removed++;
        }
        if (set.size === 0) this.sets.delete(key);
        return removed;
    }

    async smembers(key: string): Promise<string[]> {
        const set = this.sets.get(key);
        return set ? Array.from(set) : [];
    }
}

export interface CacheClient {
    get(key: string): Promise<string | null>;
    mget(...keys: string[]): Promise<(string | null)[]>;
    set(key: string, value: string, mode?: "EX", duration?: number): Promise<string | null>;
    del(...keys: string[]): Promise<number>;
    sadd(key: string, ...members: string[]): Promise<number>;
    srem(key: string, ...members: string[]): Promise<number>;
    smembers(key: string): Promise<string[]>;
}

class ResilientRedisClient implements CacheClient {
    private ioRedis: Redis | null = null;
    private fallback = new FallbackCache();
    private warnedOffline = false;

    constructor() {
        const redisUrl = process.env.REDIS_URL?.trim();
        if (redisUrl) {
            try {
                const client = new Redis(redisUrl, {
                    lazyConnect: true,
                    maxRetriesPerRequest: 1,
                    connectTimeout: 2500,
                    enableOfflineQueue: false,
                    retryStrategy: (times) => (times > 2 ? null : Math.min(times * 200, 1000)),
                });

                client.on("error", () => {
                    if (!this.warnedOffline) {
                        this.warnedOffline = true;
                        console.warn("⚠️ Redis unreachable; using in-memory hold cache fallback.");
                    }
                });

                this.ioRedis = client;
            } catch {
                this.ioRedis = null;
            }
        }
    }

    private async run<T>(redisOp: (client: Redis) => Promise<T>, fallbackOp: () => Promise<T>): Promise<T> {
        if (!this.ioRedis) return fallbackOp();
        try {
            if (this.ioRedis.status === "wait") await this.ioRedis.connect();
            if (this.ioRedis.status === "ready") return await redisOp(this.ioRedis);
        } catch {
            // Fall through to in-memory cache
        }
        return fallbackOp();
    }

    get(key: string) {
        return this.run((c) => c.get(key), () => this.fallback.get(key));
    }
    mget(...keys: string[]) {
        if (keys.length === 0) return Promise.resolve([]);
        return this.run((c) => c.mget(...keys), () => this.fallback.mget(...keys));
    }
    set(key: string, value: string, mode?: "EX", duration?: number) {
        return this.run(
            (c) => (mode === "EX" && duration ? c.set(key, value, "EX", duration) : c.set(key, value)),
            () => this.fallback.set(key, value, mode, duration)
        );
    }
    del(...keys: string[]) {
        if (keys.length === 0) return Promise.resolve(0);
        return this.run((c) => c.del(...keys), () => this.fallback.del(...keys));
    }
    sadd(key: string, ...members: string[]) {
        return this.run((c) => c.sadd(key, ...members), () => this.fallback.sadd(key, ...members));
    }
    srem(key: string, ...members: string[]) {
        return this.run((c) => c.srem(key, ...members), () => this.fallback.srem(key, ...members));
    }
    smembers(key: string) {
        return this.run((c) => c.smembers(key), () => this.fallback.smembers(key));
    }
}

const globalForRedis = globalThis as unknown as { resilientRedis: ResilientRedisClient | undefined };
export const redis = globalForRedis.resilientRedis ?? new ResilientRedisClient();
if (process.env.NODE_ENV !== "production") globalForRedis.resilientRedis = redis;

export default redis;
