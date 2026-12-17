const express = require("express");
const securityMiddleware = require("./middleware/security.middleware");
const apiLimiter = require("./middleware/rateLimit.middleware");
const adminRoutes = require("./routes/admin.routes");
const authRoutes = require("./routes/auth.routes");
const walletRoutes = require("./routes/wallet.routes");
const paymentRoutes = require("./routes/payment.routes");
const userRoutes = require("./routes/user.routes");
const qrRoutes = require("./routes/qr.routes");
const merchantRoutes = require("./routes/merchant.routes");
const economyRoutes = require("./routes/economy.routes");
const authMiddleware = require("./middleware/auth.middleware");
const { requireSuperAdmin } = require("./middleware/superAdmin.middleware");

const app = express();
securityMiddleware(app);

app.get("/", (req, res) => res.json({ message: "Suzhi Ecosystem Backend API is running." }));
app.use("/api/", apiLimiter);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admin", authMiddleware, requireSuperAdmin, adminRoutes);
app.use("/api/v1/wallet", walletRoutes);
app.use("/api/v1/transaction", authMiddleware, paymentRoutes);
app.use("/api/v1/user", authMiddleware, userRoutes);
app.use("/api/v1/qr", qrRoutes);
app.use("/api/v1/merchant", merchantRoutes);
app.use("/api/v1/economy", economyRoutes);

const errorHandler = require("./middleware/errorHandler");
app.use(errorHandler);

module.exports = app;
