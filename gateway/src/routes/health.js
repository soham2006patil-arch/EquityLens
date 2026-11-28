const express = require('express');
const router = express.Router();

const startTime = Date.now();

router.get('/health', (req, res) => {
    res.json({
        service: 'equitylens-gateway',
        status: 'UP',
        timestamp: new Date().toISOString(),
        uptime: `${Math.floor((Date.now() - startTime) / 1000)}s`,
        node: process.version
    });
});

// Gateway-aggregated health: checks all downstream services
router.get('/health/all', async (req, res) => {
    const results = { gateway: 'UP' };

    const checkService = async (name, url) => {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 3000);
            const response = await fetch(`${url}/api/health`, { signal: controller.signal });
            clearTimeout(timeout);
            const data = await response.json();
            results[name] = response.ok && data.status === 'UP' ? 'UP' : 'DOWN';
        } catch {
            results[name] = 'DOWN';
        }
    };

    await Promise.all([
        checkService('springBoot', process.env.SPRING_BOOT_URL || 'http://localhost:8080'),
        checkService('fastApi', process.env.FASTAPI_URL || 'http://localhost:8000')
    ]);

    const allUp = Object.values(results).every(s => s === 'UP');
    res.status(allUp ? 200 : 503).json({
        service: 'equitylens-platform',
        status: allUp ? 'UP' : 'DEGRADED',
        timestamp: new Date().toISOString(),
        services: results
    });
});

module.exports = router;
