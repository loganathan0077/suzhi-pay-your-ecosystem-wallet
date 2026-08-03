const walletService = require('../services/wallet.service');
const transactionService = require('../services/transaction.service');
const ApiError = require('../utils/ApiError');

exports.getBalance = async (req, res, next) => {
    try {
        const suzhiId = req.user?.suzhiId || req.params.suzhiId;
        if (!suzhiId) {
            throw new Error('User not authenticated');
        }
        const balanceData = await walletService.getBalance(suzhiId);
        res.json({ success: true, balance: balanceData.balanceFormatted, details: balanceData }); 
    } catch (error) {
        console.error('[WALLET CONTROLLER] getBalance error:', error.message);
        next(new ApiError(error.message === 'User not found' ? 404 : 500, error.message));
    }
};

exports.getHistory = async (req, res, next) => {
    try {
        const suzhiId = req.user?.suzhiId || req.params.suzhiId;
        if (!suzhiId) {
            throw new Error('User not authenticated');
        }
        const transactions = await transactionService.getHistory(suzhiId);
        res.json({ success: true, transactions });
    } catch (error) {
        console.error('[WALLET CONTROLLER] getHistory error:', error.message);
        next(new ApiError(500, error.message));
    }
};
