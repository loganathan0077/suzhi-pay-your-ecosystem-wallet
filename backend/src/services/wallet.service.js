const supabase = require("../database/supabaseClient");
const blockchain = require("../blockchain");
const cryptoUtils = require("../utils/crypto");

class WalletService {
  async getBalance(suzhiId) {
    let user = null;
    let dbError = null;
    try {
      // First verify the user exists in Supabase and get their wallet address
      const { data, error } = await supabase
        .from("users")
        .select("suzhi_id, wallet_address, phone_number")
        .eq("suzhi_id", suzhiId)
        .single();
      if (error) {
        console.error("[WALLET SERVICE] Supabase Error:", error);
        dbError = error.message || JSON.stringify(error);
      }
      if (!error) user = data;
    } catch (e) {
      console.warn("[WALLET SERVICE] Supabase query failed, proceeding with fallback wallet");
      dbError = e.message;
    }

    let walletAddress = user?.wallet_address;

    // Dev login explicitly maps to testnet wallet if enabled and user is the Dev account
    const isDevEnv = process.env.DEV_LOGIN_ENABLED === "true";
    const isDevUser = user?.phone_number === "+910000000000"; // The known dev account phone

    if (isDevEnv && isDevUser && !walletAddress) {
      walletAddress = "0xf4a65be9abe10b938901109b3c3241843ffef34257ccb80208c4758c641f64cc";
    }

    if (!walletAddress) {
      throw new Error(
        `User does not have an associated wallet address. DEBUG: isDevEnv=${isDevEnv}, DEV_LOGIN_ENABLED=${process.env.DEV_LOGIN_ENABLED}, isDevUser=${isDevUser}, userPhone=${user?.phone_number}, suzhiId=${suzhiId}, dbError=${dbError}`,
      );
    }

    // Fetch actual on-chain balance via provider interface
    return await blockchain.getBalance(walletAddress);
  }

  parseAmountToBaseUnits(amountFormatted) {
    const str = String(amountFormatted ?? "").trim();
    if (!/^\d+(\.\d{1,9})?$/.test(str)) {
      throw new Error("Invalid transfer amount: must be a positive number with at most 9 decimals");
    }
    const [whole, frac = ""] = str.split(".");
    const baseUnits = BigInt(whole + frac.padEnd(9, "0"));
    if (baseUnits <= 0n) {
      throw new Error("Invalid transfer amount: must be greater than zero");
    }
    return baseUnits;
  }

  async transfer(senderSuzhiId, receiverWalletAddress, amountFormatted) {
    if (!/^0x[0-9a-fA-F]{64}$/.test(String(receiverWalletAddress || ""))) {
      throw new Error("Invalid recipient Sui wallet address");
    }

    const amountBaseUnits = this.parseAmountToBaseUnits(amountFormatted);

    // 1. Fetch sender's encrypted private key and wallet address
    const { data: sender, error } = await supabase
      .from("users")
      .select("wallet_address, encrypted_private_key")
      .eq("suzhi_id", senderSuzhiId)
      .single();

    if (error || !sender) {
      throw new Error("Sender not found or database error");
    }

    if (!sender.wallet_address || !sender.encrypted_private_key) {
      throw new Error("Sender does not have a valid Sui wallet setup");
    }

    if (sender.wallet_address.toLowerCase() === receiverWalletAddress.toLowerCase()) {
      throw new Error("Cannot transfer to your own wallet address");
    }

    // 2. Decrypt private key
    let privateKeyString;
    try {
      privateKeyString = cryptoUtils.decrypt(sender.encrypted_private_key);
    } catch (err) {
      throw new Error("Failed to decrypt wallet private key");
    }

    // 3. Execute blockchain transfer
    let digest;
    try {
      digest = await blockchain.transfer(privateKeyString, receiverWalletAddress, amountBaseUnits);
    } catch (err) {
      throw new Error(err.message);
    } finally {
      // Overwrite memory containing private key (best effort in JS)
      privateKeyString = null;
    }

    // 5. Save transaction history
    const { error: txError } = await supabase.from("transactions").insert([
      {
        digest,
        sender_wallet: sender.wallet_address,
        receiver_wallet: receiverWalletAddress,
        sender_id: senderSuzhiId,
        amount: Number(amountBaseUnits),
        coin_type: process.env.SUZHI_COIN_TYPE || "0x2::sui::SUI", // Provide fallback just in case
        status: "SUCCESS",
        confirmed_at: new Date().toISOString(),
      },
    ]);

    if (txError) {
      console.error("[WALLET SERVICE] Failed to save transaction history:", txError);
      // We don't throw because the blockchain transfer succeeded
    }

    return { digest, senderWallet: sender.wallet_address, receiverWallet: receiverWalletAddress };
  }
}
module.exports = new WalletService();
