
const walletService = require('../services/wallet.service');
const ApiError = require('../utils/ApiError');

exports.getBalance = async (req, res, next) => {
    try {
        const suzhiId = req.params.suzhiId || 'log@suzhi';
        const balanceData = await walletService.getBalance(suzhiId);
        // Ensure we match what the frontend expects (balanceData instead of just balance). 
        // Wait, the new getBalance returns an object like { walletAddress, balanceFormatted, balanceBaseUnits }.
        // Let's pass the whole object back to the frontend.
        res.json({ success: true, balance: balanceData.balanceFormatted, details: balanceData }); 
    } catch (error) {
        console.error('[WALLET CONTROLLER] getBalance error:', error.message);
        next(new ApiError(error.message === 'User not found' ? 404 : 500, error.message));
    }
};
