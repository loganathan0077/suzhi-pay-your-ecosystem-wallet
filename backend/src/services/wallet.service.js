
const supabase = require('../database/supabaseClient');
const blockchain = require('../blockchain');

class WalletService {
    async getBalance(suzhiId) {
        // First verify the user exists in Supabase
        const { data: user, error } = await supabase
            .from('users')
            .select('suzhi_id')
            .eq('suzhi_id', suzhiId)
            .single();
            
        if (error || !user) throw new Error('User not found');

        // Fetch actual on-chain balance via provider interface
        return await blockchain.getBalance(suzhiId); 
    }
}
module.exports = new WalletService();
