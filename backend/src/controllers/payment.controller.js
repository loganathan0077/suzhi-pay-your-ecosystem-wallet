
const mockDatabase = require('../database/mockDb');

// In-memory store for intents
const paymentIntents = {};

exports.createIntent = (req, res) => {
    const { senderSuzhiId, receiverSuzhiId, amount, qrType } = req.body;
    const intentId = 'PI-' + Date.now();
    
    paymentIntents[intentId] = {
        intentId,
        senderId: senderSuzhiId,
        receiverId: receiverSuzhiId,
        amount,
        qrType: qrType || 'personal',
        status: 'CREATED',
        expiresAt: Date.now() + 15 * 60 * 1000 // 15 mins
    };
    
    res.json({ success: true, intent: paymentIntents[intentId] });
};

exports.executeIntent = (req, res) => {
    const { intentId, authProof } = req.body;
    const intent = paymentIntents[intentId];
    
    if (!intent) return res.status(404).json({ success: false, error: 'Intent not found' });
    if (intent.status !== 'CREATED') return res.status(400).json({ success: false, error: 'Intent already processed or expired' });
    if (Date.now() > intent.expiresAt) {
        intent.status = 'EXPIRED';
        return res.status(400).json({ success: false, error: 'Intent expired' });
    }
    
    intent.status = 'PROCESSING';
    
    // Generate Digital Receipt
    const receipt = {
        receiptId: 'REC-' + Math.floor(Math.random() * 100000),
        transactionId: 'TXN-SUI-' + Date.now(),
        intentId,
        sender: { id: intent.senderId, name: mockDatabase.users[intent.senderId]?.name || 'Unknown' },
        receiver: { id: intent.receiverId, name: mockDatabase.users[intent.receiverId]?.name || 'Unknown' },
        amount: intent.amount,
        status: 'SUCCESS',
        qrType: intent.qrType,
        timestamp: new Date().toISOString()
    };
    
    intent.status = 'COMPLETED';
    
    // Store in mock history
    mockDatabase.transactions.push({
        txnId: receipt.transactionId,
        sender: intent.senderId,
        receiver: intent.receiverId,
        amount: intent.amount,
        status: 'SUCCESS',
        timestamp: receipt.timestamp,
        receipt: receipt
    });
    
    res.json({ success: true, receipt });
};

exports.getHistory = (req, res) => {
    const { suzhiId } = req.params;
    const history = mockDatabase.transactions.filter(tx => tx.sender === suzhiId || tx.receiver === suzhiId).reverse();
    res.json({ success: true, transactions: history });
};
