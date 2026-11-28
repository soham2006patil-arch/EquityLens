/**
 * Global error handler middleware
 */
function errorHandler(err, req, res, _next) {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'Internal server error';

    console.error(`[ERROR] ${req.method} ${req.originalUrl} → ${status}: ${message}`);

    if (err.stack && process.env.NODE_ENV !== 'production') {
        console.error(err.stack);
    }

    res.status(status).json({
        error: message,
        path: req.originalUrl,
        timestamp: new Date().toISOString()
    });
}

module.exports = { errorHandler };
