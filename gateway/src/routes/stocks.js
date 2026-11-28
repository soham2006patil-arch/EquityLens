const express = require('express');
const router = express.Router();
const { MemoryCache } = require('../cache/memoryCache');

const SPRING_BOOT_URL = process.env.SPRING_BOOT_URL || 'http://localhost:8080';
const cache = new MemoryCache(parseInt(process.env.CACHE_TTL) || 300);

/**
 * Proxy helper: forwards requests to Spring Boot backend
 */
async function proxyToBackend(path, query = {}, res, cacheKey = null) {
    // Check cache first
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
        const url = new URL(`${SPRING_BOOT_URL}${path}`);
        Object.entries(query).forEach(([k, v]) => {
            if (v !== undefined && v !== null) url.searchParams.set(k, v);
        });

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        const response = await fetch(url.toString(), { signal: controller.signal });
        clearTimeout(timeout);

        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Backend error' }));
            return res.status(response.status).json(error);
        }

        const data = await response.json();

        // Cache successful responses
        if (cacheKey) {
            cache.set(cacheKey, data);
        }

        res.json(data);
    } catch (err) {
        if (err.name === 'AbortError') {
            return res.status(504).json({ error: 'Backend request timed out' });
        }
        console.error(`[stocks] Proxy error: ${err.message}`);
        res.status(502).json({ error: 'Backend service unavailable' });
    }
}

// Search symbols
router.get('/search', (req, res) => {
    const { keywords } = req.query;
    if (!keywords || keywords.trim().length === 0) {
        return res.status(400).json({ error: 'Missing required parameter: keywords' });
    }
    proxyToBackend('/api/stocks/search', { keywords }, res, `search:${keywords.toLowerCase()}`);
});

// Markets summary
router.get('/markets', (req, res) => {
    proxyToBackend('/api/stocks/markets', {}, res, 'markets:summary');
});

// Global quote
router.get('/quote/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(`/api/stocks/quote/${encodeURIComponent(symbol)}`, {}, res, `quote:${symbol}`);
});

// Time series - daily
router.get('/timeseries/daily/:symbol', (req, res) => {
    const { symbol } = req.params;
    const { outputsize } = req.query;
    proxyToBackend(
        `/api/stocks/timeseries/daily/${encodeURIComponent(symbol)}`,
        { outputsize },
        res,
        `daily:${symbol}:${outputsize || 'compact'}`
    );
});

// Time series - weekly
router.get('/timeseries/weekly/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(
        `/api/stocks/timeseries/weekly/${encodeURIComponent(symbol)}`,
        {},
        res,
        `weekly:${symbol}`
    );
});

// Time series - monthly
router.get('/timeseries/monthly/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(
        `/api/stocks/timeseries/monthly/${encodeURIComponent(symbol)}`,
        {},
        res,
        `monthly:${symbol}`
    );
});

// Company overview
router.get('/overview/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(`/api/stocks/overview/${encodeURIComponent(symbol)}`, {}, res, `overview:${symbol}`);
});

// Income statement
router.get('/income/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(`/api/stocks/income/${encodeURIComponent(symbol)}`, {}, res, `income:${symbol}`);
});

// Balance sheet
router.get('/balance/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(`/api/stocks/balance/${encodeURIComponent(symbol)}`, {}, res, `balance:${symbol}`);
});

// Cash flow
router.get('/cashflow/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(`/api/stocks/cashflow/${encodeURIComponent(symbol)}`, {}, res, `cashflow:${symbol}`);
});

// Earnings
router.get('/earnings/:symbol', (req, res) => {
    const { symbol } = req.params;
    proxyToBackend(`/api/stocks/earnings/${encodeURIComponent(symbol)}`, {}, res, `earnings:${symbol}`);
});

module.exports = router;
