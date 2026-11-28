/**
 * Simple in-memory TTL cache for API responses.
 * Prevents redundant Alpha Vantage API calls during development.
 */
class MemoryCache {
    constructor(ttlSeconds = 300) {
        this.ttl = ttlSeconds * 1000;
        this.store = new Map();
        this.stats = { hits: 0, misses: 0 };

        // Periodic cleanup every 60 seconds
        this._cleanup = setInterval(() => this.evictExpired(), 60000);
        this._cleanup.unref();
    }

    get(key) {
        const entry = this.store.get(key);
        if (!entry) {
            this.stats.misses++;
            return null;
        }
        if (Date.now() > entry.expiry) {
            this.store.delete(key);
            this.stats.misses++;
            return null;
        }
        this.stats.hits++;
        return entry.value;
    }

    set(key, value) {
        this.store.set(key, {
            value,
            expiry: Date.now() + this.ttl,
            created: new Date().toISOString()
        });
    }

    delete(key) {
        return this.store.delete(key);
    }

    clear() {
        this.store.clear();
    }

    evictExpired() {
        const now = Date.now();
        let evicted = 0;
        for (const [key, entry] of this.store) {
            if (now > entry.expiry) {
                this.store.delete(key);
                evicted++;
            }
        }
        if (evicted > 0) {
            console.log(`[cache] Evicted ${evicted} expired entries. Size: ${this.store.size}`);
        }
    }

    getStats() {
        return {
            size: this.store.size,
            ...this.stats,
            hitRate: this.stats.hits + this.stats.misses > 0
                ? (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(1) + '%'
                : 'N/A'
        };
    }

    destroy() {
        clearInterval(this._cleanup);
        this.store.clear();
    }
}

module.exports = { MemoryCache };
