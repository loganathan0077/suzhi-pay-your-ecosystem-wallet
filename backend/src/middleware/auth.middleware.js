const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const authMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new ApiError(401, 'Unauthorized: Missing or invalid token');
        }

        const token = authHeader.split(' ')[1];
        if (!token) {
            throw new ApiError(401, 'Unauthorized: Missing token');
        }

        // Decode the token
        const decoded = jwt.verify(token, env.JWT_SECRET);
        req.user = decoded; // Contains { suzhiId: '...', phone: '...' }

        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return next(new ApiError(401, 'Unauthorized: Token expired', 'TOKEN_EXPIRED'));
        }
        return next(new ApiError(401, 'Unauthorized: Invalid token', 'INVALID_TOKEN'));
    }
};

module.exports = authMiddleware;
