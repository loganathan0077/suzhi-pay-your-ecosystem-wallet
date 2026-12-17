const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middleware/auth.middleware");
const firebaseAuthMiddleware = require("../middleware/firebaseAuth.middleware");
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
router.post("/firebase", firebaseAuthMiddleware, authController.firebaseLogin);
router.post("/link-google", authMiddleware, firebaseAuthMiddleware, authController.linkGoogle);
router.post("/logout", authController.logout);
module.exports = router;
