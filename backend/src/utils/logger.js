
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const logStream = fs.createWriteStream(path.join(__dirname, '../../production.log'), { flags: 'a' });

const maskSensitiveData = (data) => {
    if (!data) return data;
    const masked = { ...data };
    const sensitiveKeys = ['authorization', 'token', 'otp', 'password', 'pin'];
    for (const key of Object.keys(masked)) {
        if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk))) {
            masked[key] = '***MASKED***';
        }
    }
    return masked;
};

exports.log = (level, message, meta = {}) => {
    const logEntry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        ...maskSensitiveData(meta)
    };
    const logStr = JSON.stringify(logEntry);
    console.log(logStr);
    logStream.write(logStr + '\n');
};

exports.requestLogger = (req, res, next) => {
    req.id = crypto.randomUUID();
    res.setHeader('X-Request-ID', req.id);
    
    exports.log('INFO', 'Incoming Request', { 
        requestId: req.id,
        method: req.method, 
        url: req.url, 
        ip: req.ip,
        headers: req.headers
    });
    
    next();
};
