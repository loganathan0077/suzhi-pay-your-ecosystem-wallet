const BlockchainProvider = require('./BlockchainProvider');
const { getFullnodeUrl, SuiClient } = require('@mysten/sui/client');

class SuiProvider extends BlockchainProvider {
    constructor() {
        super();
        this.network = process.env.SUI_NETWORK;
        this.coinType = process.env.SUZHI_COIN_TYPE;
        this.rpcUrl = process.env.SUI_RPC_URL;
        
        // We only require TREASURY_PRIVATE_KEY if we are going to perform transactions.
        this.treasuryKey = process.env.TREASURY_PRIVATE_KEY;

        if (!this.network || !this.coinType) {
            console.error('[SUI PROVIDER] Missing required environment variables: SUI_NETWORK or SUZHI_COIN_TYPE');
            throw new Error('Sui Provider misconfigured: missing required environment variables.');
        }

        const url = this.rpcUrl || getFullnodeUrl(this.network);
        this.client = new SuiClient({ url });
        console.log(`[BLOCKCHAIN] Initialized SuiClient for network: ${this.network}, coinType: ${this.coinType}`);
    }
    
    async createWallet(suzhiId) {
        throw new Error('Not implemented for non-custodial or pre-existing wallet flows.');
    }
    
    async getBalance(addressOrId) {
        try {
            const balance = await this.client.getBalance({
                owner: addressOrId,
                coinType: this.coinType,
            });
            return balance.totalBalance;
        } catch (error) {
            console.error(`[SUI PROVIDER] Error getting balance for ${addressOrId}:`, error.message);
            throw new Error('Failed to fetch balance from Sui network');
        }
    }
    
    async transfer(fromId, toId, amount) {
        throw new Error('Transfer via provider requires transaction block building and signing. Not fully implemented.');
    }
    
    async getTransaction(txHash) {
        try {
            const tx = await this.client.getTransactionBlock({
                digest: txHash,
                options: { showEffects: true, showBalanceChanges: true }
            });
            return { status: tx.effects?.status?.status === 'success' ? 'success' : 'failed', hash: txHash };
        } catch (error) {
            console.error('[SUI PROVIDER] Error getting transaction:', error.message);
            throw new Error('Failed to fetch transaction');
        }
    }
    
    async validateAddress(address) {
        return typeof address === 'string' && address.startsWith('0x') && address.length === 66;
    }
}
module.exports = SuiProvider;
