const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");
const { requireSuperAdmin } = require("../middleware/superAdmin.middleware");
const economyService = require("../services/economy.service");

const router = express.Router();

router.use(authMiddleware);
router.use(requireSuperAdmin);

router.get("/overview", async (req, res) => {
  try {
    const data = await economyService.getOverview();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Failed to load economy overview",
    });
  }
});

router.get("/wallets", async (req, res) => {
  try {
    const data = await economyService.getWallets(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Failed to load wallets",
    });
  }
});

router.get("/transactions", async (req, res) => {
  try {
    const data = await economyService.getTransactions(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Failed to load transactions",
    });
  }
});

router.post("/mint", async (req, res) => {
  try {
    const data = await economyService.mintTokens({
      adminSuzhiId: req.user.suzhiId,
      recipient: req.body?.recipient,
      amount: req.body?.amount,
      category: req.body?.category,
      reason: req.body?.reason,
      referenceId: req.body?.referenceId,
      idempotencyKey: req.headers["idempotency-key"] || req.body?.idempotencyKey,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err && err.message ? err.message : "Mint failed",
    });
  }
});

router.post("/transfer", async (req, res) => {
  try {
    const data = await economyService.transferTokens({
      adminSuzhiId: req.user.suzhiId,
      recipient: req.body?.recipient,
      amount: req.body?.amount,
      category: req.body?.category,
      reason: req.body?.reason,
      referenceId: req.body?.referenceId,
      idempotencyKey: req.headers["idempotency-key"] || req.body?.idempotencyKey,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err && err.message ? err.message : "Transfer failed",
    });
  }
});

router.post("/distributions/import", async (req, res) => {
  try {
    const data = await economyService.importDistributionCsv({
      adminSuzhiId: req.user.suzhiId,
      rows: req.body?.rows,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err && err.message ? err.message : "CSV import failed",
    });
  }
});

router.post("/distributions/:id/execute", async (req, res) => {
  try {
    const data = await economyService.executeDistributionBatch({
      adminSuzhiId: req.user.suzhiId,
      batchId: req.params.id,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(err?.statusCode || 400).json({
      success: false,
      message: err && err.message ? err.message : "Batch execution failed",
    });
  }
});

router.get("/distributions/:id", async (req, res) => {
  try {
    const data = await economyService.getDistributionBatch(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(404).json({
      success: false,
      message: err && err.message ? err.message : "Batch not found",
    });
  }
});

router.get("/merchants", async (req, res) => {
  try {
    const data = await economyService.getMerchants(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to load merchants" });
  }
});

router.get("/treasury", async (req, res) => {
  try {
    const data = await economyService.getTreasury();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to load treasury" });
  }
});

router.get("/reports", async (req, res) => {
  try {
    const data = await economyService.getReports(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to load reports" });
  }
});

module.exports = router;
