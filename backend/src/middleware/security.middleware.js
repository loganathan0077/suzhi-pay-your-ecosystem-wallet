const helmet = require("helmet");
const cors = require("cors");
const express = require("express");

const PRODUCTION_ORIGINS = ["https://suzhi-pay-your-ecosystem-wallet.vercel.app"];

function getAllowedOrigins() {
  const extra = (process.env.CORS_ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return [...new Set([...PRODUCTION_ORIGINS, ...extra])];
}

function isOriginAllowed(origin) {
  if (!origin) return true; // Non-browser / health checks
  if (getAllowedOrigins().includes(origin)) return true;
  if (
    process.env.NODE_ENV !== "production" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    return true;
  }
  return false;
}

const securityMiddleware = (app) => {
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
      credentials: false,
    }),
  );
  app.use(express.json({ limit: "10kb" }));
};

securityMiddleware.isOriginAllowed = isOriginAllowed;

module.exports = securityMiddleware;
