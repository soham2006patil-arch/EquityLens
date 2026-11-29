const express = require('express');
const router = express.Router();
const BACKEND_URL = process.env.SPRING_BOOT_URL || 'http://localhost:8080';

// Forward auth requests and their cookie/CSRF headers without exposing any
// signing key or MongoDB configuration to the browser.
router.use(async (req, res) => {
    const target = new URL(`/api/auth${req.path}`, BACKEND_URL);
    target.search = new URLSearchParams(req.query).toString();
    const headers = {};
    if (req.headers.cookie) headers.cookie = req.headers.cookie;
    if (req.headers['x-xsrf-token']) headers['x-xsrf-token'] = req.headers['x-xsrf-token'];
    if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];
    headers['x-forwarded-proto'] = req.protocol;

    try {
        const response = await fetch(target, {
            method: req.method,
            // A free Render backend can take longer than 15 seconds to wake.
            signal: AbortSignal.timeout(60000),
            headers,
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body || {})
        });
        const setCookies = typeof response.headers.getSetCookie === 'function'
            ? response.headers.getSetCookie()
            : (response.headers.get('set-cookie') ? [response.headers.get('set-cookie')] : []);
        setCookies.forEach(cookie => res.append('Set-Cookie', cookie));
        res.status(response.status);
        const contentType = response.headers.get('content-type');
        if (contentType) res.set('Content-Type', contentType);
        const body = await response.text();
        if (!body) return res.end();
        return res.send(body);
    } catch (error) {
        console.error(`[auth] Backend proxy failed: ${error.message}`);
        return res.status(502).json({ error: 'Authentication service unavailable' });
    }
});

module.exports = router;
