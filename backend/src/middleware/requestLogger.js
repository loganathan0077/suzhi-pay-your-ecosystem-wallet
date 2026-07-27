
const { v4: uuidv4 } = require('uuid');
const { log } = require('../utils/logger');

// Mask sensitive fields
const maskData = (data) => {
    if (!data || typeof data !== 'object') return data;
    const masked = { ...data };
    const sensitiveKeys = ['otp', 'password', 'token', 'accessToken', 'refreshToken', 'authProof'];
    
    for (const key of Object.keys(masked)) {
        if (sensitiveKeys.includes(key)) {
            masked[key] = '***MASKED***';
        } else if (typeof masked[key] === 'object') {
            masked[key] = maskData(masked[key]);
        }
    }
    return masked;
};

const requestLogger = (req, res, next) => {
    req.id = uuidv4();
    
    // Log incoming request
    log('INFO', `INCOMING ${req.method} ${req.originalUrl}`, {
        requestId: req.id,
        ip: req.ip,
        body: maskData(req.body)
    });

    // Attach requestId to response headers
    res.setHeader('X-Request-ID', req.id);

    next();
};

module.exports = requestLogger;
