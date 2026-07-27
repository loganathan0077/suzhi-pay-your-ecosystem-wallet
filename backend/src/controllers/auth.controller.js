const authService = require('../services/auth.service');
const ApiError = require('../utils/ApiError');

exports.requestOtp = (req, res, next) => {
    if (!req.body.phone || req.body.phone.length < 10) return next(new ApiError(400, 'Validation Failed: Invalid phone number'));
    const { phone } = req.body;
    console.log(`[AUTH] OTP requested for ${phone}`);
    res.json({ success: true, message: 'OTP sent successfully (hint: use 123456)' });
};

exports.verifyOtp = async (req, res, next) => {
    if (!req.body.phone || !req.body.otp) return next(new ApiError(400, 'Validation Failed: Missing phone or OTP'));
    const { phone, otp } = req.body;
    
    try {
        const authData = await authService.verifyOtpAndLogin(phone, otp);
        res.json({
            success: true,
            accessToken: authData.accessToken,
            refreshToken: authData.refreshToken,
            user: {
                suzhiId: authData.suzhiId,
                name: authData.name
            }
        });
    } catch (err) {
        return next(new ApiError(401, err.message));
    }
};

exports.refreshToken = async (req, res, next) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ success: false, errorCode: "UNAUTHORIZED", message: 'Refresh token missing' });
    
    try {
        const tokens = await authService.refreshToken(refreshToken);
        res.json({
            success: true,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken
        });
    } catch (err) {
        return res.status(401).json({ success: false, errorCode: "UNAUTHORIZED", message: err.message });
    }
};

exports.logout = (req, res, next) => {
    console.log('[AUTH] User logged out securely.');
    res.json({ success: true, message: 'Logged out successfully' });
};
