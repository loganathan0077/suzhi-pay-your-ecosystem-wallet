
const supabase = require('../database/supabaseClient');
const blockchain = require('../blockchain');

class WalletService {
    async getBalance(suzhiId) {
        let user = null;
        try {
            // First verify the user exists in Supabase and get their wallet address
            const { data, error } = await supabase
                .from('users')
                .select('suzhi_id, wallet_address')
                .eq('suzhi_id', suzhiId)
                .single();
            if (!error) user = data;
        } catch (e) {
            console.warn('[WALLET SERVICE] Supabase query failed, proceeding with fallback wallet');
        }

        // For this phase, if the user doesn't have a wallet address in DB, use the primary testnet wallet
        const walletAddress = user?.wallet_address || '0xf4a65be9abe10b938901109b3c3241843ffef34257ccb80208c4758c641f64cc';

        // Fetch actual on-chain balance via provider interface
        return await blockchain.getBalance(walletAddress); 
    }
}
module.exports = new WalletService();
