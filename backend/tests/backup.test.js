const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const cryptoUtils = require("../src/utils/crypto");
const { encryptBackup, decryptBackup, verifyBackupRecords } = require("../src/utils/backupCrypto");

const TEST_ENCRYPTION_KEY = "1111111111111111111111111111111111111111111111111111111111111111";
const TEST_BACKUP_PASSWORD = "correct-backup-password-123";

describe("Encrypted Wallet Backup & Verification", () => {
  let savedEnv;

  beforeEach(() => {
    savedEnv = { ...process.env };
    process.env.ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;
    process.env.ACTIVE_ENCRYPTION_KEY_VERSION = "1";
  });

  afterEach(() => {
    process.env = savedEnv;
  });

  it("verifies a valid encrypted backup and matching wallet addresses", () => {
    const kp = new Ed25519Keypair();
    const payload = {
      exported_at: new Date().toISOString(),
      network: "testnet",
      records: [
        {
          suzhi_id: "user1@suzhi",
          wallet_address: kp.getPublicKey().toSuiAddress(),
          encrypted_private_key: cryptoUtils.encrypt(kp.getSecretKey()),
          encryption_version: 1,
        },
      ],
    };

    const encrypted = encryptBackup(payload, TEST_BACKUP_PASSWORD);
    const decrypted = decryptBackup(encrypted, TEST_BACKUP_PASSWORD);
    const { allPassed, results } = verifyBackupRecords(decrypted.records);

    assert.equal(allPassed, true);
    assert.equal(results[0].passed, true);
  });

  it("rejects decryption with an incorrect backup password", () => {
    const encrypted = encryptBackup({ records: [] }, TEST_BACKUP_PASSWORD);
    assert.throws(() => decryptBackup(encrypted, "wrong-backup-password-123"));
  });

  it("rejects a corrupted backup payload", () => {
    const encrypted = encryptBackup({ records: [] }, TEST_BACKUP_PASSWORD);
    const parts = encrypted.split(":");
    parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith("00") ? "ff" : "00");
    assert.throws(() => decryptBackup(parts.join(":"), TEST_BACKUP_PASSWORD));
  });

  it("detects wallet-address mismatch during backup verification", () => {
    const kp = new Ed25519Keypair();
    const payload = {
      records: [
        {
          suzhi_id: "user1@suzhi",
          wallet_address: "0x0000000000000000000000000000000000000000000000000000000000000000",
          encrypted_private_key: cryptoUtils.encrypt(kp.getSecretKey()),
          encryption_version: 1,
        },
      ],
    };

    const encrypted = encryptBackup(payload, TEST_BACKUP_PASSWORD);
    const decrypted = decryptBackup(encrypted, TEST_BACKUP_PASSWORD);
    const { allPassed, results } = verifyBackupRecords(decrypted.records);

    assert.equal(allPassed, false);
    assert.equal(results[0].passed, false);
  });
});

const { validateBackupPassword } = require("../scripts/backup_wallets");

describe("Backup Password Prompt Validation", () => {
  it("rejects an empty password", () => {
    assert.throws(() => validateBackupPassword("", TEST_ENCRYPTION_KEY), /cannot be empty/);
    assert.throws(() => validateBackupPassword("   ", TEST_ENCRYPTION_KEY), /cannot be empty/);
  });

  it("rejects a password shorter than 12 characters", () => {
    assert.throws(() => validateBackupPassword("shortpass", TEST_ENCRYPTION_KEY), /at least 12/);
  });

  it("rejects reuse of ENCRYPTION_KEY", () => {
    assert.throws(
      () => validateBackupPassword(TEST_ENCRYPTION_KEY, TEST_ENCRYPTION_KEY),
      /must not reuse ENCRYPTION_KEY/,
    );
  });

  it("accepts a valid strong backup password", () => {
    assert.doesNotThrow(() => validateBackupPassword(TEST_BACKUP_PASSWORD, TEST_ENCRYPTION_KEY));
  });
});
