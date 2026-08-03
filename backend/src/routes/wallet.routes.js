const express = require('express');
const router = express.Router();
const walletController = require('../controllers/wallet.controller');

// Support both with and without suzhiId for frontend compatibility
router.get('/balance', walletController.getBalance);
router.get('/balance/:suzhiId', walletController.getBalance);
router.get('/history', walletController.getHistory);
router.get('/history/:suzhiId', walletController.getHistory);

module.exports = router;