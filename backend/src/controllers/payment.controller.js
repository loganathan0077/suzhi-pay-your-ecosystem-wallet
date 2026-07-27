
const paymentService = require('../services/payment.service');
const ApiError = require('../utils/ApiError');
const transactionService = require('../services/transaction.service');

exports.createIntent = async (req, res, next) => {
    try {
        const { senderSuzhiId, receiverSuzhiId, amount, qrType } = req.body;
        const intent = await paymentService.createIntent(senderSuzhiId, receiverSuzhiId, amount, qrType);
        res.json({ success: true, intent });
    } catch (error) {
        console.error('[PAYMENT CONTROLLER] createIntent error:', error.message);
        next(new ApiError(400, error.message));
    }
};

exports.executeIntent = async (req, res, next) => {
    try {
        const { intentId, authProof } = req.body;
        const receipt = await paymentService.executeIntent(intentId, authProof);
        res.json({ success: true, receipt });
    } catch (error) {
        console.error('[PAYMENT CONTROLLER] executeIntent error:', error.message);
        next(new ApiError(400, error.message));
    }
};

exports.getHistory = async (req, res, next) => {
    try {
        const { suzhiId } = req.params;
        const transactions = await transactionService.getHistory(suzhiId);
        res.json({ success: true, transactions });
    } catch (error) {
        console.error('[PAYMENT CONTROLLER] getHistory error:', error.message);
        next(new ApiError(500, error.message));
    }
};
