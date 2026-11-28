const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
let upstream, gateway, base;
let upstreamStatus = 200;

before(async () => {
    upstream = http.createServer((req, res) => {
        if (req.url === '/api/health') {
            res.writeHead(upstreamStatus, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ status: 'UP' }));
        }
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            res.writeHead(200, {
                'Content-Type': 'application/json',
                'Set-Cookie': ['EQUITYLENS_AUTH=test; Path=/; HttpOnly; Secure; SameSite=Lax', 'XSRF-TOKEN=test; Path=/; Secure; SameSite=Lax']
            });
            res.end(JSON.stringify({ path: req.url, method: req.method, cookie: req.headers.cookie, csrf: req.headers['x-xsrf-token'], body: body && JSON.parse(body) }));
        });
    });
    await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve));
    process.env.SPRING_BOOT_URL = process.env.FASTAPI_URL = `http://127.0.0.1:${upstream.address().port}`;
    process.env.CORS_ORIGINS = 'https://equitylens.example';
    const app = require('../src/server');
    gateway = await new Promise(resolve => { const server = app.listen(0, '127.0.0.1', () => resolve(server)); });
    base = `http://127.0.0.1:${gateway.address().port}`;
});
after(async () => {
    await Promise.all([gateway, upstream].filter(Boolean).map(server => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); })));
});

test('gateway health is uncached and supports the configured frontend origin', async () => {
    const response = await fetch(base + '/api/health', { headers: { Origin: 'https://equitylens.example' } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://equitylens.example');
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
});
test('auth and preferences preserve cookies, CSRF headers, paths and JSON bodies', async () => {
    for (const path of ['/api/auth/login', '/api/preferences/general']) {
        const response = await fetch(base + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: 'XSRF-TOKEN=test', 'X-XSRF-TOKEN': 'test' },
            body: JSON.stringify({ example: 'value' })
        });
        assert.equal(response.headers.getSetCookie().length, 2);
        assert.match(response.headers.getSetCookie()[0], /HttpOnly; Secure; SameSite=Lax/);
        assert.deepEqual(await response.json(), { path, method: 'POST', cookie: 'XSRF-TOKEN=test', csrf: 'test', body: { example: 'value' } });
    }
});
test('aggregate health does not report UP for an upstream HTTP failure', async () => {
    assert.equal((await fetch(base + '/api/health/all')).status, 200);
    upstreamStatus = 503;
    const response = await fetch(base + '/api/health/all');
    assert.equal(response.status, 503);
    assert.equal((await response.json()).status, 'DEGRADED');
});
