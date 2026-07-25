
const mockDatabase = require('../database/mockDb');

exports.requestOtp = (req, res) => {
    if (!req.body.phone || req.body.phone.length < 10) return res.status(400).json({ success: false, error: 'Validation Failed: Invalid phone number' });
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ success: false, error: 'Phone required' });
    console.log(`[AUTH] OTP requested for ${phone}`);
    res.json({ success: true, message: 'OTP sent successfully (hint: use 123456)' });
};

exports.verifyOtp = (req, res) => {
    if (!req.body.phone || !req.body.otp) return res.status(400).json({ success: false, error: 'Validation Failed: Missing phone or OTP' });
    const { phone, otp } = req.body;
    if (otp !== '123456') return res.status(401).json({ success: false, error: 'Invalid OTP' });
    
    // Auto-login or create user
    const suzhiId = "SZ-10000001"; // Mock returning the first user
    res.json({
        success: true,
        accessToken: 'mock_jwt_access_token',
        refreshToken: 'mock_jwt_refresh_token',
        user: {
            suzhiId: suzhiId,
            name: mockDatabase.users[suzhiId].name
        }
    });
};

exports.refreshToken = (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ success: false, errorCode: "UNAUTHORIZED", message: 'Refresh token missing' });
    if (refreshToken !== 'mock_jwt_refresh_token') return res.status(401).json({ success: false, errorCode: "UNAUTHORIZED", message: 'Refresh token invalid or expired' });
    
    res.json({
        success: true,
        accessToken: 'mock_jwt_access_token_renewed',
        refreshToken: 'mock_jwt_refresh_token_renewed'
    });
};

exports.logout = (req, res) => {
    // In a real DB, you'd revoke the refresh token here
    console.log('[AUTH] User logged out securely.');
    res.json({ success: true, message: 'Logged out successfully' });
};
