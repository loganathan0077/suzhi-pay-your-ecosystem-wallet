
const { log } = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    let errorCode = err.errorCode || 'INTERNAL_ERROR';

    // Mask true internal errors from client
    if (statusCode === 500) {
        log('ERROR', 'Unhandled Server Exception', { error: err.stack, requestId: req.id });
        message = 'An unexpected error occurred. Please try again later.';
    } else {
        log('WARN', 'API Error', { statusCode, errorCode, message, requestId: req.id });
    }

    res.status(statusCode).json({
        success: false,
        errorCode,
        message
    });
};

module.exports = errorHandler;
