
const mockDatabase = require('../database/mockDb');

// In-memory store for merchants
const merchants = {};

exports.register = (req, res) => {
    const { ownerSuzhiId, businessName, category, address, settlementPreference } = req.body;
    
    if (!ownerSuzhiId || !businessName || !category) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const merchantId = 'SZ-MERCH-' + Math.floor(1000 + Math.random() * 9000);
    
    merchants[merchantId] = {
        merchantId,
        ownerSuzhiId,
        businessName,
        category,
        address: address || '',
        settlementPreference: settlementPreference || 'daily',
        status: 'PENDING', // PENDING, VERIFIED, SUSPENDED
        roles: {
            [ownerSuzhiId]: 'OWNER'
        },
        createdAt: new Date().toISOString()
    };

    res.json({ success: true, merchant: merchants[merchantId], message: 'Registration submitted for verification.' });
};

exports.getProfile = (req, res) => {
    const { merchantId } = req.params;
    const merchant = merchants[merchantId];
    
    if (!merchant) return res.status(404).json({ success: false, error: 'Merchant not found' });
    
    res.json({ success: true, merchant });
};
