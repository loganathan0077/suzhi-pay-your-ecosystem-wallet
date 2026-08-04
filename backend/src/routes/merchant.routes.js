const express = require("express");
const router = express.Router();
const merchantController = require("../controllers/merchant.controller");

// RBAC Middleware mock
const checkRole = (allowedRoles) => (req, res, next) => {
  // In production, extract user ID from JWT and check merchant.roles[userId]
  next();
};

router.post("/register", merchantController.register);
router.get(
  "/profile/:merchantId",
  checkRole(["OWNER", "MANAGER", "VIEWER"]),
  merchantController.getProfile,
);

module.exports = router;
