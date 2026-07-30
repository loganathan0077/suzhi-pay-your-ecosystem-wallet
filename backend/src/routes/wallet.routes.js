const express = require('express');
const router = express.Router();
const walletController = require('../controllers/wallet.controller');

// Support both with and without suzhiId for frontend compatibility
router.get('/balance', walletController.getBalance);
router.get('/balance/:suzhiId', walletController.getBalance);

module.exports = router;