
const mockDatabase = require('../database/mockDb');

exports.getProfile = (req, res) => {
    const { suzhiId } = req.params;
    const user = mockDatabase.users[suzhiId];
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    
    res.json({
        success: true,
        profile: {
            name: user.name,
            suzhiId: suzhiId,
            status: user.status,
            photoUrl: "https://ui-avatars.com/api/?name=" + encodeURIComponent(user.name) + "&background=1E3A8A&color=fff",
            unreadNotifications: 2
        }
    });
};

exports.getNotifications = (req, res) => {
    res.json({
        success: true,
        notifications: [
            { id: 1, title: 'Welcome to Suzhi Pay', body: 'Your account is secure.', date: new Date().toISOString() },
            { id: 2, title: 'Security Alert', body: 'New login detected.', date: new Date().toISOString() }
        ]
    });
};

// Mock settings store
const userSettings = {
    'SZ-10000001': {
        phone: '+1 555-0199',
        email: 'loganathan@example.com',
        memberSince: '2026-01-15T00:00:00Z',
        isVerified: true,
        preferences: { theme: 'system', hideBalance: false, autoLock: true },
        security: { biometricsEnabled: true, activeSessions: 1 }
    }
};

exports.getSettings = (req, res) => {
    const { suzhiId } = req.params;
    const settings = userSettings[suzhiId] || userSettings['SZ-10000001'];
    res.json({ success: true, settings });
};

exports.updatePreferences = (req, res) => {
    const { suzhiId } = req.params;
    const { preferences } = req.body;
    if (userSettings[suzhiId]) {
        userSettings[suzhiId].preferences = { ...userSettings[suzhiId].preferences, ...preferences };
    }
    res.json({ success: true, preferences: userSettings[suzhiId]?.preferences });
};

exports.updateSecurity = (req, res) => {
    const { suzhiId } = req.params;
    const { security } = req.body;
    if (userSettings[suzhiId]) {
        userSettings[suzhiId].security = { ...userSettings[suzhiId].security, ...security };
    }
    res.json({ success: true, security: userSettings[suzhiId]?.security });
};
