const crypto = require("crypto");
require("dotenv").config();

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 12 bytes for GCM

// ENCRYPTION_KEY must be a 32-byte hex string (64 hex characters) or a 32-byte string.
function getEncryptionKey() {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error("ENCRYPTION_KEY environment variable is missing.");
  }
  // If it's a 64-character hex string, parse it as hex. Otherwise, convert string to buffer (must be 32 bytes).
  if (key.length === 64 && /^[0-9a-fA-F]+$/.test(key)) {
    return Buffer.from(key, "hex");
  }

  const bufferKey = Buffer.from(key, "utf8");
  if (bufferKey.length !== 32) {
    throw new Error(
      `ENCRYPTION_KEY must be exactly 32 bytes long (currently ${bufferKey.length} bytes).`,
    );
  }
  return bufferKey;
}

/**
 * Encrypts a plaintext string (like a private key).
 * @param {string} text - The plaintext to encrypt.
 * @returns {string} - The encrypted string in format: iv:authTag:encryptedText
 */
function encrypt(text) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return `${iv.toString("hex")}:${authTag}:${encrypted}`;
}

/**
 * Decrypts a previously encrypted string.
 * @param {string} encryptedText - The string in format: iv:authTag:encryptedText
 * @returns {string} - The decrypted plaintext.
 */
function decrypt(encryptedText) {
  if (!encryptedText) throw new Error("No encrypted text provided");

  const key = getEncryptionKey();
  const parts = encryptedText.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted text format");
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedHex, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

module.exports = {
  encrypt,
  decrypt,
};
