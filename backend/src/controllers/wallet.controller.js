const walletService = require("../services/wallet.service");
const transactionService = require("../services/transaction.service");
const ApiError = require("../utils/ApiError");

exports.getBalance = async (req, res, next) => {
  try {
    const authSuzhiId = req.user?.suzhiId;
    if (!authSuzhiId) {
      return next(new ApiError(401, "User not authenticated"));
    }
    if (req.params.suzhiId && req.params.suzhiId !== authSuzhiId) {
      return next(new ApiError(403, "Forbidden: Suzhi ID mismatch"));
    }
    const balanceData = await walletService.getBalance(authSuzhiId);
    res.json({ success: true, balance: balanceData.balanceFormatted, details: balanceData });
  } catch (error) {
    console.error("[WALLET CONTROLLER] getBalance error:", error.message);
    next(new ApiError(error.message === "User not found" ? 404 : 500, error.message));
  }
};

exports.transfer = async (req, res, next) => {
  try {
    const suzhiId = req.user?.suzhiId;
    const { toAddress, amount } = req.body;

    if (!suzhiId) throw new Error("User not authenticated");
    if (!toAddress) throw new Error("Destination wallet address is required");
    if (!amount || amount <= 0) throw new Error("Amount must be greater than 0");

    const result = await walletService.transfer(suzhiId, toAddress, amount);
    res.json({ success: true, digest: result.digest, message: "Transfer successful" });
  } catch (error) {
    console.error("[WALLET CONTROLLER] transfer error:", error.message);
    next(new ApiError(500, error.message));
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const suzhiId = req.user?.suzhiId || req.params.suzhiId;
    if (!suzhiId) {
      throw new Error("User not authenticated");
    }
    const transactions = await transactionService.getHistory(suzhiId);
    res.json({ success: true, transactions });
  } catch (error) {
    console.error("[WALLET CONTROLLER] getHistory error:", error.message);
    next(new ApiError(500, error.message));
  }
};
