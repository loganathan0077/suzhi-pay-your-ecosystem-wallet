const express = require("express");
const router = express.Router();
const walletController = require("../controllers/wallet.controller");
const authMiddleware = require("../middleware/auth.middleware");

// Support both with and without suzhiId for frontend compatibility
router.post("/transfer", authMiddleware, walletController.transfer);
router.get("/balance", authMiddleware, walletController.getBalance);
router.get("/balance/:suzhiId", authMiddleware, walletController.getBalance);
router.get("/history", authMiddleware, walletController.getHistory);
router.get("/history/:suzhiId", authMiddleware, walletController.getHistory);

module.exports = router;
