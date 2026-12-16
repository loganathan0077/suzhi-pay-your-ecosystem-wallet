const crypto = require("crypto");
const readline = require("readline");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const cryptoUtils = require("./crypto");

const ALGORITHM = "aes-256-gcm";
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const KEY_LENGTH = 32;

// Explicit scrypt parameters (N=16384, r=8, p=1)
const SCRYPT_PARAMS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 32 * 1024 * 1024,
};

/**
 * Derives a 32-byte key from a backup password and salt using scrypt.
 * @param {string} password
 * @param {Buffer} salt
 * @returns {Buffer}
 */
function deriveBackupKey(password, salt) {
  if (!password || password.length < 12) {
    throw new Error("BACKUP_PASSWORD must be at least 12 characters long.");
  }
  return crypto.scryptSync(password, salt, KEY_LENGTH, SCRYPT_PARAMS);
}

/**
 * Encrypts a JSON-serializable backup payload using scrypt + AES-256-GCM.
 * Format: saltHex:ivHex:authTagHex:encryptedHex
 * @param {object} payload
 * @param {string} password
 * @returns {string}
 */
function encryptBackup(payload, password) {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = deriveBackupKey(password, salt);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(JSON.stringify(payload), "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return `${salt.toString("hex")}:${iv.toString("hex")}:${authTag}:${encrypted}`;
}

/**
 * Decrypts and parses an encrypted backup string using scrypt + AES-256-GCM.
 * @param {string} encryptedContent
 * @param {string} password
 * @returns {object}
 */
function decryptBackup(encryptedContent, password) {
  if (!encryptedContent) {
    throw new Error("Backup content is empty.");
  }
  const parts = encryptedContent.trim().split(":");
  if (parts.length !== 4) {
    throw new Error("Invalid backup file format.");
  }

  const [saltHex, ivHex, authTagHex, encryptedHex] = parts;
  const salt = Buffer.from(saltHex, "hex");
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const key = deriveBackupKey(password, salt);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedHex, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return JSON.parse(decrypted);
}

/**
 * Verifies each wallet record in a decrypted backup against ENCRYPTION_KEY.
 * Never logs or returns decrypted private keys.
 * @param {Array<{suzhi_id: string, wallet_address: string, encrypted_private_key: string}>} records
 * @returns {{ allPassed: boolean, results: Array<{ suzhi_id: string, passed: boolean }> }}
 */
function verifyBackupRecords(records) {
  const results = [];
  let allPassed = true;

  for (const record of records) {
    let decrypted = null;
    let passed = false;
    try {
      decrypted = cryptoUtils.decrypt(record.encrypted_private_key);
      const kp = Ed25519Keypair.fromSecretKey(decrypted);
      passed = kp.getPublicKey().toSuiAddress() === record.wallet_address;
    } catch {
      passed = false;
    } finally {
      decrypted = null;
    }
    if (!passed) {
      allPassed = false;
    }
    results.push({ suzhi_id: record.suzhi_id, passed });
  }

  return { allPassed, results };
}

/**
 * Validates that a backup password is non-empty, >= 12 chars, and distinct from ENCRYPTION_KEY.
 * @param {string} password
 * @param {string | undefined} encryptionKey
 */
function validateBackupPassword(password, encryptionKey) {
  if (!password || password.trim().length === 0) {
    throw new Error("BACKUP_PASSWORD cannot be empty.");
  }
  if (password.length < 12) {
    throw new Error("BACKUP_PASSWORD must be at least 12 characters long.");
  }
  if (encryptionKey && password === encryptionKey) {
    throw new Error("BACKUP_PASSWORD must not reuse ENCRYPTION_KEY.");
  }
}

/**
 * Prompts for a password from stdin without echoing characters.
 * @param {string} promptText
 * @returns {Promise<string>}
 */
function promptHiddenPassword(promptText = "Enter BACKUP_PASSWORD: ") {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    rl.stdoutMuted = true;
    rl._writeToOutput = function _writeToOutput(stringToWrite) {
      if (!rl.stdoutMuted) {
        rl.output.write(stringToWrite);
      }
    };
    process.stdout.write(promptText);
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

module.exports = {
  SCRYPT_PARAMS,
  encryptBackup,
  decryptBackup,
  verifyBackupRecords,
  validateBackupPassword,
  promptHiddenPassword,
};
