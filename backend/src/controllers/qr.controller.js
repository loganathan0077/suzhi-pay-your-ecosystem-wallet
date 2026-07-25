
const mockDatabase = require('../database/mockDb');

exports.resolveQr = (req, res) => {
    const { qrData } = req.body;
    if (!qrData || !qrData.startsWith('suzhi://pay')) {
        return res.status(400).json({ success: false, errorCode: 'INVALID_QR', message: 'Unrecognized QR format.' });
    }

    try {
        const url = new URL(qrData);
        const to = url.searchParams.get('to');
        const type = url.searchParams.get('type');
        const amt = url.searchParams.get('amt');
        const exp = url.searchParams.get('exp');

        const recipient = mockDatabase.users[to];
        if (!recipient) {
            return res.status(404).json({ success: false, errorCode: 'INVALID_USER', message: 'Recipient Suzhi ID not found.' });
        }

        if (exp) {
            const expTime = parseInt(exp, 10);
            if (Date.now() > expTime) {
                return res.status(400).json({ success: false, errorCode: 'EXPIRED_QR', message: 'This QR code has expired.' });
            }
        }

        res.json({
            success: true,
            intent: {
                recipientId: to,
                recipientName: recipient.name,
                type: type || 'personal',
                amount: amt ? parseInt(amt, 10) : null,
                isAmountLocked: !!amt
            }
        });
    } catch (error) {
        return res.status(400).json({ success: false, errorCode: 'INVALID_QR', message: 'Malformed QR data.' });
    }
};
