const express = require('express');
const router = express.Router();
const { MemoryCache } = require('../cache/memoryCache');

const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';
const cache = new MemoryCache(parseInt(process.env.CACHE_TTL) || 300);

/**
 * Proxy helper: forwards requests to Python FastAPI analytics service
 */
async function proxyToAnalytics(path, query = {}, body = null, method = 'GET', res, cacheKey = null) {
    if (cacheKey) {
        const cached = cache.get(cacheKey);
        if (cached) {
            if (Array.isArray(cached)) {
                return res.json(cached);
            }
            return res.json({ ...cached, _cached: true });
        }
    }

    try {
        const url = new URL(`${FASTAPI_URL}${path}`);
        Object.entries(query).forEach(([k, v]) => {
            if (v !== undefined && v !== null) url.searchParams.set(k, v);
        });

        const options = {
            method,
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(15000)
        };
        if (body && method !== 'GET') {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(url.toString(), options);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Analytics error' }));
            return res.status(response.status).json(error);
        }

        const data = await response.json();

        if (cacheKey) {
            cache.set(cacheKey, data);
        }

        res.json(data);
    } catch (err) {
        if (err.name === 'TimeoutError' || err.name === 'AbortError') {
            return res.status(504).json({ error: 'Analytics request timed out' });
        }
        console.error(`[analysis] Proxy error: ${err.message}`);
        res.status(502).json({ error: 'Analytics service unavailable' });
    }
}

// Technical indicators - POST with price data
router.post('/indicators', (req, res) => {
    const { prices, indicators } = req.body;
    if (!prices || !Array.isArray(prices)) {
        return res.status(400).json({ error: 'Missing required field: prices (array)' });
    }
    proxyToAnalytics('/api/analysis/indicators', {}, req.body, 'POST', res);
});

// Returns calculation
router.post('/returns', (req, res) => {
    const { prices } = req.body;
    if (!prices || !Array.isArray(prices)) {
        return res.status(400).json({ error: 'Missing required field: prices (array)' });
    }
    proxyToAnalytics('/api/analysis/returns', {}, req.body, 'POST', res);
});

// Volatility calculation
router.post('/volatility', (req, res) => {
    const { prices } = req.body;
    if (!prices || !Array.isArray(prices)) {
        return res.status(400).json({ error: 'Missing required field: prices (array)' });
    }
    proxyToAnalytics('/api/analysis/volatility', {}, req.body, 'POST', res);
});

// Drawdown calculation
router.post('/drawdown', (req, res) => {
    const { prices } = req.body;
    if (!prices || !Array.isArray(prices)) {
        return res.status(400).json({ error: 'Missing required field: prices (array)' });
    }
    proxyToAnalytics('/api/analysis/drawdown', {}, req.body, 'POST', res);
});

module.exports = router;
