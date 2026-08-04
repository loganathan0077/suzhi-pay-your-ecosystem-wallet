const supabase = require("../database/supabaseClient");
const receiptService = require("./receipt.service");
const blockchain = require("../blockchain");

class TransactionService {
  async executeBlockchainTransfer(senderId, receiverId, amount) {
    // Delegate to the abstract blockchain provider
    return await blockchain.transfer(senderId, receiverId, amount);
  }

  async getHistory(suzhiId) {
    // Fetch user's wallet address first
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("wallet_address")
      .eq("suzhi_id", suzhiId)
      .single();

    if (userError || !user?.wallet_address) {
      console.error("[TXN SERVICE] Error fetching user wallet:", userError);
      return []; // Return empty history if no wallet
    }

    const walletAddress = user.wallet_address;

    // Fetch transactions where user is sender or receiver
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .or(`sender_wallet.eq.${walletAddress},receiver_wallet.eq.${walletAddress}`)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[TXN SERVICE] Error fetching history:", error);
      throw new Error("Database Error");
    }

    return data.map((tx) => ({
      txnId: tx.id,
      digest: tx.digest,
      senderWallet: tx.sender_wallet,
      receiverWallet: tx.receiver_wallet,
      senderId: tx.sender_id,
      receiverId: tx.receiver_id,
      amount: tx.amount,
      coinType: tx.coin_type,
      status: tx.status,
      timestamp: tx.created_at,
      confirmedAt: tx.confirmed_at,
    }));
  }
}
module.exports = new TransactionService();
