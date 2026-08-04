const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin.controller");
router.get("/treasury/status", adminController.getTreasuryStatus);
module.exports = router;
