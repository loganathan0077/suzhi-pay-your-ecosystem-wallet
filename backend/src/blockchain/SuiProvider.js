
const BlockchainProvider = require('./BlockchainProvider');

class SuiProvider extends BlockchainProvider {
    // TODO: Require @mysten/sui.js in the future
    
    async createWallet(suzhiId) {
        throw new Error('Sui SDK not yet integrated');
    }
    
    async getBalance(addressOrId) {
        throw new Error('Sui SDK not yet integrated');
    }
    
    async transfer(fromId, toId, amount) {
        throw new Error('Sui SDK not yet integrated');
    }
    
    async getTransaction(txHash) {
        throw new Error('Sui SDK not yet integrated');
    }
    
    async validateAddress(address) {
        throw new Error('Sui SDK not yet integrated');
    }
}
module.exports = SuiProvider;
