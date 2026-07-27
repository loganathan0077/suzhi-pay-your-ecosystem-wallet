
const userService = require('../services/user.service');
const notificationService = require('../services/notification.service');
const ApiError = require('../utils/ApiError');

exports.getProfile = async (req, res, next) => {
    try {
        const profile = await userService.getProfile(req.params.suzhiId);
        res.json({ success: true, profile });
    } catch (err) {
        console.error('[USER CONTROLLER] getProfile error:', err.message);
        next(new ApiError(404, err.message));
    }
};

exports.getNotifications = async (req, res, next) => {
    try {
        const notifications = await notificationService.getNotifications(req.params.suzhiId);
        res.json({ success: true, notifications });
    } catch (err) {
        next(new ApiError(500, err.message));
    }
};

exports.getSettings = async (req, res, next) => {
    try {
        const settings = await userService.getSettings(req.params.suzhiId);
        res.json({ success: true, settings });
    } catch (err) {
        console.error('[USER CONTROLLER] getSettings error:', err.message);
        next(new ApiError(404, err.message));
    }
};

exports.updatePreferences = async (req, res, next) => {
    try {
        const preferences = await userService.updatePreferences(req.params.suzhiId, req.body.preferences);
        res.json({ success: true, preferences });
    } catch (err) {
        console.error('[USER CONTROLLER] updatePreferences error:', err.message);
        next(new ApiError(500, err.message));
    }
};

exports.updateSecurity = async (req, res, next) => {
    try {
        const security = await userService.updateSecurity(req.params.suzhiId, req.body.security);
        res.json({ success: true, security });
    } catch (err) {
        console.error('[USER CONTROLLER] updateSecurity error:', err.message);
        next(new ApiError(500, err.message));
    }
};
