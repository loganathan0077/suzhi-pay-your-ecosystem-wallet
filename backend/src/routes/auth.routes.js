const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const validate = require("../middleware/validate");
const {
  requestOtpSchema,
  verifyOtpSchema,
  refreshTokenSchema,
} = require("../validators/auth.validator");
router.post("/request-otp", validate(requestOtpSchema), authController.requestOtp);
router.post("/verify-otp", validate(verifyOtpSchema), authController.verifyOtp);
router.post("/refresh", validate(refreshTokenSchema), authController.refreshToken);
router.post("/dev-login", authController.devLogin);
router.post("/logout", authController.logout);
module.exports = router;
