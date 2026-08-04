const supabase = require("../database/supabaseClient");

class ReceiptService {
  async generateReceipt(intent, transactionId, senderName, receiverName) {
    const receiptId = "REC-" + Math.floor(Math.random() * 1000000);

    const receiptData = {
      receipt_id: receiptId,
      digest: transactionId, // transactionId passed is likely the digest from Sui
      sender_wallet: intent.sender_wallet || "unknown", // Need fallback if not strictly passed
      receiver_wallet: intent.receiver_wallet || "unknown",
      sender_id: intent.sender_id,
      receiver_id: intent.receiver_id,
      amount: intent.amount,
      coin_type: process.env.SUZHI_COIN_TYPE || "0x2::sui::SUI",
      status: "SUCCESS",
      qr_type: intent.qr_type,
      intent_id: intent.intent_id,
      confirmed_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("transactions")
      .insert([receiptData])
      .select()
      .single();
    if (error) {
      console.error("[RECEIPT SERVICE] Error generating receipt:", error);
      throw new Error("Failed to generate receipt");
    }

    return {
      receiptId: data.receipt_id,
      digest: data.digest,
      intentId: data.intent_id,
      sender: { id: data.sender_id, name: senderName, wallet: data.sender_wallet },
      receiver: { id: data.receiver_id, name: receiverName, wallet: data.receiver_wallet },
      amount: data.amount,
      coinType: data.coin_type,
      status: data.status,
      qrType: data.qr_type,
      timestamp: data.created_at,
      confirmedAt: data.confirmed_at,
    };
  }
}
module.exports = new ReceiptService();
