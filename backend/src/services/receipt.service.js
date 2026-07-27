
const supabase = require('../database/supabaseClient');

class ReceiptService {
    async generateReceipt(intent, transactionId, senderName, receiverName) {
        const receiptId = 'REC-' + Math.floor(Math.random() * 1000000);
        
        const receiptData = {
            receipt_id: receiptId,
            transaction_id: transactionId,
            intent_id: intent.intent_id,
            sender_id: intent.sender_id,
            receiver_id: intent.receiver_id,
            amount: intent.amount,
            status: 'SUCCESS',
            qr_type: intent.qr_type
        };

        const { data, error } = await supabase.from('transactions').insert([receiptData]).select().single();
        if (error) {
            console.error('[RECEIPT SERVICE] Error generating receipt:', error);
            throw new Error('Failed to generate receipt');
        }

        return {
            receiptId: data.receipt_id,
            transactionId: data.transaction_id,
            intentId: data.intent_id,
            sender: { id: data.sender_id, name: senderName },
            receiver: { id: data.receiver_id, name: receiverName },
            amount: data.amount,
            status: data.status,
            qrType: data.qr_type,
            timestamp: data.created_at
        };
    }
}
module.exports = new ReceiptService();
