const crypto = require("crypto");
require("dotenv").config();

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 12 bytes for GCM

/**
 * Validates and parses a 32-byte encryption key (64-char hex or 32-byte UTF-8).
 * @param {string} key
 * @param {string} envName
 * @returns {Buffer}
 */
function parseKey(key, envName) {
  if (!key) {
    throw new Error(`${envName} environment variable is missing.`);
  }
  if (key.length === 64 && /^[0-9a-fA-F]+$/.test(key)) {
    return Buffer.from(key, "hex");
  }
  const bufferKey = Buffer.from(key, "utf8");
  if (bufferKey.length !== 32) {
    throw new Error(
      `${envName} must be exactly 32 bytes long (currently ${bufferKey.length} bytes).`,
    );
  }
  return bufferKey;
}

/**
 * Returns the active encryption key version (defaults to "1").
 * @returns {number}
 */
function getActiveKeyVersion() {
  const raw = process.env.ACTIVE_ENCRYPTION_KEY_VERSION || "1";
  const version = Number.parseInt(raw, 10);
  if (!Number.isInteger(version) || version < 1 || String(version) !== String(raw).trim()) {
    throw new Error(`Invalid ACTIVE_ENCRYPTION_KEY_VERSION: ${raw}`);
  }
  return version;
}

/**
 * Resolves the encryption key Buffer for a specific version.
 * Version 1 checks ENCRYPTION_KEY_V1 first, then falls back to ENCRYPTION_KEY.
 * @param {number} version
 * @returns {Buffer}
 */
function getEncryptionKey(version = getActiveKeyVersion()) {
  if (version === 1) {
    const key = process.env.ENCRYPTION_KEY_V1 || process.env.ENCRYPTION_KEY;
    const envName = process.env.ENCRYPTION_KEY_V1 ? "ENCRYPTION_KEY_V1" : "ENCRYPTION_KEY";
    return parseKey(key, envName);
  }
  const envName = `ENCRYPTION_KEY_V${version}`;
  return parseKey(process.env[envName], envName);
}

/**
 * Encrypts a plaintext string using the active key version.
 * @param {string} text - The plaintext to encrypt.
 * @returns {string} - Encrypted string in format: v<version>:iv:authTag:encryptedText
 */
function encrypt(text) {
  const version = getActiveKeyVersion();
  const key = getEncryptionKey(version);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return `v${version}:${iv.toString("hex")}:${authTag}:${encrypted}`;
}

/**
 * Decrypts a versioned (v<N>:iv:authTag:encrypted) or legacy unversioned (iv:authTag:encrypted) string.
 * Never falls back to another key if authentication fails.
 * @param {string} encryptedText
 * @returns {string}
 */
function decrypt(encryptedText) {
  if (!encryptedText) throw new Error("No encrypted text provided");

  const parts = encryptedText.split(":");
  let version;
  let ivHex;
  let authTagHex;
  let encryptedHex;

  if (parts.length === 3) {
    // Legacy unversioned record -> Version 1
    version = 1;
    [ivHex, authTagHex, encryptedHex] = parts;
  } else if (parts.length === 4 && /^v\d+$/.test(parts[0])) {
    version = Number.parseInt(parts[0].slice(1), 10);
    if (!Number.isInteger(version) || version < 1) {
      throw new Error(`Invalid encryption key version: ${parts[0]}`);
    }
    [, ivHex, authTagHex, encryptedHex] = parts;
  } else {
    throw new Error("Invalid encrypted text format");
  }

  const key = getEncryptionKey(version);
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
  getActiveKeyVersion,
  getEncryptionKey,
};
