
const BlockchainProvider = require('./BlockchainProvider');

class MockProvider extends BlockchainProvider {
    async createWallet(suzhiId) {
        return { address: 'mock_address_' + suzhiId, privateKey: 'mock_key' };
    }
    
    async getBalance(addressOrId) {
        return {
            walletAddress: addressOrId,
            coinType: 'mock::SUZHI',
            symbol: 'SUZHI',
            decimals: 9,
            balanceBaseUnits: '1000000000000',
            balanceFormatted: '1000',
            network: 'mock'
        };
    }
    
    async transfer(fromId, toId, amount) {
        console.log(`[MOCK BLOCKCHAIN] Transferred ${amount} SZT from ${fromId} to ${toId}`);
        return 'TXN-MOCK-' + Date.now();
    }
    
    async getTransaction(txHash) {
        return { status: 'success', hash: txHash };
    }
    
    async validateAddress(address) {
        return true;
    }
}
module.exports = MockProvider;
