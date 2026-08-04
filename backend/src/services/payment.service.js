const supabase = require("../database/supabaseClient");
const transactionService = require("./transaction.service");
const receiptService = require("./receipt.service");
const auditService = require("./audit.service");

class PaymentService {
  async createIntent(senderId, receiverId, amount, qrType) {
    // 1. Validate Sender
    const { data: sender, error: senderError } = await supabase
      .from("users")
      .select("*")
      .eq("suzhi_id", senderId)
      .single();
    if (senderError || !sender) throw new Error("Invalid sender");

    // 2. Validate Receiver (Could be user or merchant)
    const { data: receiver, error: receiverError } = await supabase
      .from("users")
      .select("*")
      .eq("suzhi_id", receiverId)
      .single();
    if (receiverError || !receiver) throw new Error("Invalid receiver");

    // 3. Verify sender balance (Mock check for now)
    if (amount <= 0) throw new Error("Invalid amount");

    const intentId = "PI-" + Date.now();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    // 4. Create Payment Intent
    const intentData = {
      intent_id: intentId,
      sender_id: senderId,
      receiver_id: receiverId,
      amount,
      qr_type: qrType || "personal",
      status: "CREATED",
      expires_at: expiresAt,
    };

    const { data: intent, error: intentError } = await supabase
      .from("payment_intents")
      .insert([intentData])
      .select()
      .single();
    if (intentError) {
      console.error("[PAYMENT SERVICE] Failed to create intent:", intentError);
      throw new Error("Failed to create payment intent");
    }

    console.log(`[PAYMENT SERVICE] Created Intent ${intentId}`);
    auditService.logEvent({
      userId: senderId,
      action: "PAYMENT_INTENT_CREATED",
      moduleName: "Payment",
      description: `Created intent ${intentId} for ${amount}`,
    });

    return {
      intentId: intent.intent_id,
      senderId: intent.sender_id,
      receiverId: intent.receiver_id,
      amount: intent.amount,
      qrType: intent.qr_type,
      status: intent.status,
      expiresAt: intent.expires_at,
    };
  }

  async executeIntent(intentId, authProof) {
    // Fetch Intent
    const { data: intent, error: fetchError } = await supabase
      .from("payment_intents")
      .select("*")
      .eq("intent_id", intentId)
      .single();
    if (fetchError || !intent) throw new Error("Intent not found");

    // Idempotency / State Checks
    if (intent.status !== "CREATED") {
      throw new Error("Intent already processed or expired");
    }
    if (new Date() > new Date(intent.expires_at)) {
      await supabase
        .from("payment_intents")
        .update({ status: "EXPIRED" })
        .eq("intent_id", intentId);
      throw new Error("Intent expired");
    }

    // Lock Intent (Optimistic processing)
    const { error: lockError } = await supabase
      .from("payment_intents")
      .update({ status: "PROCESSING" })
      .eq("intent_id", intentId)
      .eq("status", "CREATED");
    if (lockError)
      throw new Error("Idempotency failure: Intent is currently processing by another thread");

    console.log(`[PAYMENT SERVICE] Payment Started for ${intentId}`);

    try {
      // 5. Execute Blockchain Payment
      const blockchainHash = await transactionService.executeBlockchainTransfer(
        intent.sender_id,
        intent.receiver_id,
        intent.amount,
      );

      // Fetch names for receipt
      const { data: sender } = await supabase
        .from("users")
        .select("name")
        .eq("suzhi_id", intent.sender_id)
        .single();
      const { data: receiver } = await supabase
        .from("users")
        .select("name")
        .eq("suzhi_id", intent.receiver_id)
        .single();

      // 6. Generate Receipt & Transaction Record
      const receipt = await receiptService.generateReceipt(
        intent,
        blockchainHash,
        sender?.name || "Unknown",
        receiver?.name || "Unknown",
      );

      // 7. Mark Intent Completed
      await supabase
        .from("payment_intents")
        .update({
          status: "COMPLETED",
          blockchain_tx_hash: blockchainHash,
          updated_at: new Date().toISOString(),
        })
        .eq("intent_id", intentId);

      console.log(`[PAYMENT SERVICE] Payment Completed for ${intentId}`);
      auditService.logEvent({
        userId: intent.sender_id,
        action: "PAYMENT_COMPLETED",
        moduleName: "Payment",
        description: `Executed payment ${intentId}`,
      });

      return receipt;
    } catch (error) {
      console.error("[PAYMENT SERVICE] Payment execution failed:", error);
      // Revert intent status on critical failure
      await supabase
        .from("payment_intents")
        .update({
          status: "FAILED",
          failure_reason: error.message,
          updated_at: new Date().toISOString(),
        })
        .eq("intent_id", intentId);

      console.log(`[PAYMENT SERVICE] Payment Failed for ${intentId}`);
      auditService.logEvent({
        userId: intent.sender_id,
        action: "PAYMENT_FAILED",
        moduleName: "Payment",
        description: `Failed payment ${intentId}: ${error.message}`,
      });
      throw new Error("Transaction execution failed: " + error.message);
    }
  }
}
module.exports = new PaymentService();
