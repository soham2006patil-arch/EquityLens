require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const healthRoutes = require('./routes/health');
const stockRoutes = require('./routes/stocks');
const analysisRoutes = require('./routes/analysis');
const authRoutes = require('./routes/auth');
const preferencesRoutes = require('./routes/preferences');
const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/requestLogger');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

// ── Security & parsing ──────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
    origin: (process.env.CORS_ORIGINS || 'http://localhost:4200,http://localhost:4201').split(',').map(value => value.trim()).filter(Boolean),
    credentials: true
}));
app.use(express.json({ limit: '1mb' }));
// Authenticated responses must never be cached by the hosting CDN.
app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

// ── Logging ─────────────────────────────────────────────────────────────────
app.use(morgan('dev'));
app.use(requestLogger);

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/preferences', preferencesRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/analysis', analysisRoutes);

// ── Error handling ──────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start ───────────────────────────────────────────────────────────────────
if (require.main === module) {
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🌐 EquityLens Gateway running on http://localhost:${PORT}`);
    console.log(`   → Auth routes:           /api/auth/** → Spring Boot`);
    console.log(`   → Preferences routes:    /api/preferences/** → Spring Boot`);
    console.log(`   → Spring Boot backend: ${process.env.SPRING_BOOT_URL || 'http://localhost:8080'}`);
    console.log(`   → FastAPI analytics:   ${process.env.FASTAPI_URL || 'http://localhost:8000'}`);
    console.log(`   → Cache TTL:           ${process.env.CACHE_TTL || 300}s\n`);
});

process.on('SIGTERM', () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
});
}

module.exports = app;
