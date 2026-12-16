const BlockchainProvider = require("./BlockchainProvider");

class SuiProvider extends BlockchainProvider {
  constructor() {
    super();
    this.network = process.env.SUI_NETWORK;
    this.coinType = process.env.SUZHI_COIN_TYPE;
    this.rpcUrl = process.env.SUI_RPC_URL;

    // We only require TREASURY_PRIVATE_KEY if we are going to perform transactions.
    this.treasuryKey = process.env.TREASURY_PRIVATE_KEY;

    if (!this.network || !this.coinType) {
      console.error(
        "[SUI PROVIDER] Missing required environment variables: SUI_NETWORK or SUZHI_COIN_TYPE",
      );
      throw new Error("Sui Provider misconfigured: missing required environment variables.");
    }

    const fallbackUrl =
      this.network === "testnet"
        ? "https://fullnode.testnet.sui.io:443"
        : "https://fullnode.mainnet.sui.io:443";
    const baseUrl = this.rpcUrl || fallbackUrl;

    // Use dynamic import since @mysten/sui is ESM only
    this.clientPromise = import("@mysten/sui/grpc").then(({ SuiGrpcClient }) => {
      console.log(
        `[BLOCKCHAIN] Initialized SuiGrpcClient for network: ${this.network}, coinType: ${this.coinType}`,
      );
      return new SuiGrpcClient({ baseUrl, network: this.network });
    });
  }

  async createWallet(suzhiId) {
    throw new Error("Not implemented for non-custodial or pre-existing wallet flows.");
  }

  async getBalance(addressOrId) {
    try {
      const client = await this.clientPromise;
      const balanceResponse = await client.getBalance({
        owner: addressOrId,
        coinType: this.coinType,
      });

      // Support both SDK response formats safely
      const balanceBaseUnits =
        balanceResponse?.totalBalance ?? balanceResponse?.balance?.balance ?? "0";

      const decimals = 9; // SUZHI has 9 decimals
      const balanceFormatted = (Number(balanceBaseUnits) / Math.pow(10, decimals)).toString();

      return {
        walletAddress: addressOrId,
        coinType: this.coinType,
        symbol: "SUZHI",
        decimals: decimals,
        balanceBaseUnits: balanceBaseUnits,
        balanceFormatted: balanceFormatted,
        network: this.network,
      };
    } catch (error) {
      console.error("[SUI PROVIDER] Error getting balance for", addressOrId, ":", error);
      throw new Error("Failed to fetch balance from Sui network");
    }
  }

  async transfer(fromPrivateKeyString, toAddress, amountBaseUnits) {
    try {
      const { Transaction } = require("@mysten/sui/transactions");
      const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");

      const keypair = Ed25519Keypair.fromSecretKey(fromPrivateKeyString);
      const senderAddress = keypair.getPublicKey().toSuiAddress();
      const client = await this.clientPromise;

      const coinsRes = await client.listCoins({
        owner: senderAddress,
        coinType: this.coinType,
      });
      const coins = coinsRes?.objects || coinsRes?.data || [];

      if (coins.length === 0) {
        throw new Error("No SUZHI coins found in sender wallet");
      }

      const totalBalance = coins.reduce((acc, c) => acc + BigInt(c.balance || 0), 0n);
      if (totalBalance < BigInt(amountBaseUnits)) {
        throw new Error("Insufficient SUZHI balance");
      }

      const tx = new Transaction();
      tx.setSender(senderAddress);
      const amountStr = amountBaseUnits.toString();

      const primaryCoin = tx.object(coins[0].objectId || coins[0].coinObjectId);

      if (coins.length > 1) {
        const restCoins = coins.slice(1).map((c) => tx.object(c.objectId || c.coinObjectId));
        tx.mergeCoins(primaryCoin, restCoins);
      }

      const [coinToTransfer] = tx.splitCoins(primaryCoin, [tx.pure.u64(amountStr)]);
      tx.transferObjects([coinToTransfer], tx.pure.address(toAddress));

      const result = await client.signAndExecuteTransaction({
        signer: keypair,
        transaction: tx,
        include: { effects: true },
      });

      if (result.$kind === "FailedTransaction") {
        throw new Error(result.FailedTransaction?.effects?.status?.error || "Transaction failed");
      }
      if (result.$kind !== "Transaction" || !result.Transaction?.digest) {
        throw new Error("Unexpected transaction execution response");
      }

      const digest = result.Transaction.digest;
      await client.waitForTransaction({ digest });
      const confirmed = await client.getTransaction({
        digest,
        include: { effects: true },
      });

      if (
        confirmed.$kind !== "Transaction" ||
        confirmed.Transaction?.effects?.status?.success !== true
      ) {
        throw new Error(`Transaction ${digest} did not succeed on-chain`);
      }

      return digest;
    } catch (error) {
      console.error("[SUI PROVIDER] Error during transfer:", error.message);
      throw new Error(`Transfer failed: ${error.message}`);
    }
  }

  async getTransaction(txHash) {
    try {
      const client = await this.clientPromise;
      const tx = await client.getTransactionBlock({
        digest: txHash,
        options: { showEffects: true, showBalanceChanges: true },
      });
      return {
        status: tx.effects?.status?.status === "success" ? "success" : "failed",
        hash: txHash,
      };
    } catch (error) {
      console.error("[SUI PROVIDER] Error getting transaction:", error.message);
      throw new Error("Failed to fetch transaction");
    }
  }

  async validateAddress(address) {
    return typeof address === "string" && address.startsWith("0x") && address.length === 66;
  }
}
module.exports = SuiProvider;
