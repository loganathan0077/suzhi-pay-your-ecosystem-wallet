
const supabase = require('../database/supabaseClient');
const receiptService = require('./receipt.service');
const blockchain = require('../blockchain');

class TransactionService {
    async executeBlockchainTransfer(senderId, receiverId, amount) {
        // Delegate to the abstract blockchain provider
        return await blockchain.transfer(senderId, receiverId, amount);
    }

    async getHistory(suzhiId) {
        // Fetch receipts where user is sender or receiver
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .or(`sender_id.eq.${suzhiId},receiver_id.eq.${suzhiId}`)
            .order('created_at', { ascending: false });
            
        if (error) {
            console.error('[TXN SERVICE] Error fetching history:', error);
            throw new Error('Database Error');
        }

        return data.map(tx => ({
            txnId: tx.transaction_id,
            sender: tx.sender_id,
            receiver: tx.receiver_id,
            amount: tx.amount,
            status: tx.status,
            timestamp: tx.created_at
        }));
    }
}
module.exports = new TransactionService();
