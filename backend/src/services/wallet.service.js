
const supabase = require('../database/supabaseClient');
const blockchain = require('../blockchain');

class WalletService {
    async getBalance(suzhiId) {
        let user = null;
        let dbError = null;
        try {
            // First verify the user exists in Supabase and get their wallet address
            const { data, error } = await supabase
                .from('users')
                .select('suzhi_id, wallet_address, phone_number')
                .eq('suzhi_id', suzhiId)
                .single();
            if (error) {
                console.error('[WALLET SERVICE] Supabase Error:', error);
                dbError = error.message || JSON.stringify(error);
            }
            if (!error) user = data;
        } catch (e) {
            console.warn('[WALLET SERVICE] Supabase query failed, proceeding with fallback wallet');
            dbError = e.message;
        }

        let walletAddress = user?.wallet_address;

        // Dev login explicitly maps to testnet wallet if enabled and user is the Dev account
        const isDevEnv = process.env.DEV_LOGIN_ENABLED === 'true';
        const isDevUser = user?.phone_number === '+910000000000'; // The known dev account phone
        
        if (isDevEnv && isDevUser && !walletAddress) {
            walletAddress = '0xf4a65be9abe10b938901109b3c3241843ffef34257ccb80208c4758c641f64cc';
        }

        if (!walletAddress) {
            throw new Error(`User does not have an associated wallet address. DEBUG: isDevEnv=${isDevEnv}, DEV_LOGIN_ENABLED=${process.env.DEV_LOGIN_ENABLED}, isDevUser=${isDevUser}, userPhone=${user?.phone_number}, suzhiId=${suzhiId}, dbError=${dbError}`);
        }

        // Fetch actual on-chain balance via provider interface
        return await blockchain.getBalance(walletAddress); 
    }
}
module.exports = new WalletService();
