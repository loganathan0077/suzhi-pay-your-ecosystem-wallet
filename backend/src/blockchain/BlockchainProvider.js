/**
 * Abstract Interface for Blockchain Operations.
 * All providers (Mock, Sui) must implement these methods.
 */
class BlockchainProvider {
  async createWallet(suzhiId) {
    throw new Error("Not implemented");
  }
  async getBalance(addressOrId) {
    throw new Error("Not implemented");
  }
  async transfer(fromId, toId, amount) {
    throw new Error("Not implemented");
  }
  async getTransaction(txHash) {
    throw new Error("Not implemented");
  }
  async validateAddress(address) {
    throw new Error("Not implemented");
  }
}
module.exports = BlockchainProvider;
