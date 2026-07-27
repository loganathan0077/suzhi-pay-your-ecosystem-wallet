
const walletService = require('../services/wallet.service');
const ApiError = require('../utils/ApiError');

exports.getBalance = async (req, res, next) => {
    try {
        const balance = await walletService.getBalance(req.params.suzhiId);
        res.json({ success: true, balance }); 
    } catch (error) {
        console.error('[WALLET CONTROLLER] getBalance error:', error.message);
        
        next(new ApiError(error.message === 'User not found' ? 404 : 500, error.message));
    }
};
