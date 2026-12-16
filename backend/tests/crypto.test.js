const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const cryptoUtils = require("../src/utils/crypto");

const TEST_KEY_V1 = "1111111111111111111111111111111111111111111111111111111111111111";
const TEST_KEY_V2 = "2222222222222222222222222222222222222222222222222222222222222222";
const WRONG_KEY = "9999999999999999999999999999999999999999999999999999999999999999";

describe("Versioned AES-256-GCM Wallet Encryption", () => {
  let savedEnv;

  beforeEach(() => {
    savedEnv = { ...process.env };
    delete process.env.ENCRYPTION_KEY;
    delete process.env.ENCRYPTION_KEY_V1;
    delete process.env.ENCRYPTION_KEY_V2;
    delete process.env.ACTIVE_ENCRYPTION_KEY_VERSION;
  });

  afterEach(() => {
    process.env = savedEnv;
  });

  it("decrypts legacy unversioned (3-part) records as Version 1", () => {
    process.env.ENCRYPTION_KEY = TEST_KEY_V1;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", Buffer.from(TEST_KEY_V1, "hex"), iv);
    let enc = cipher.update("legacy-secret-payload", "utf8", "hex");
    enc += cipher.final("hex");
    const tag = cipher.getAuthTag().toString("hex");
    const legacyPayload = `${iv.toString("hex")}:${tag}:${enc}`;

    assert.equal(cryptoUtils.decrypt(legacyPayload), "legacy-secret-payload");
  });

  it("encrypts and decrypts using Version 2 when ACTIVE_ENCRYPTION_KEY_VERSION=2", () => {
    process.env.ENCRYPTION_KEY_V1 = TEST_KEY_V1;
    process.env.ENCRYPTION_KEY_V2 = TEST_KEY_V2;
    process.env.ACTIVE_ENCRYPTION_KEY_VERSION = "2";

    const encrypted = cryptoUtils.encrypt("v2-secret-payload");
    assert.ok(encrypted.startsWith("v2:"), "Expected v2: prefix");
    assert.equal(cryptoUtils.decrypt(encrypted), "v2-secret-payload");
  });

  it("rejects decryption with an incorrect key (no silent fallback)", () => {
    process.env.ENCRYPTION_KEY_V1 = TEST_KEY_V1;
    process.env.ENCRYPTION_KEY_V2 = TEST_KEY_V2;
    process.env.ACTIVE_ENCRYPTION_KEY_VERSION = "2";

    const encrypted = cryptoUtils.encrypt("strict-key-test");
    process.env.ENCRYPTION_KEY_V2 = WRONG_KEY;

    assert.throws(() => cryptoUtils.decrypt(encrypted));
  });

  it("rejects tampered ciphertext", () => {
    process.env.ENCRYPTION_KEY_V1 = TEST_KEY_V1;
    process.env.ACTIVE_ENCRYPTION_KEY_VERSION = "1";

    const encrypted = cryptoUtils.encrypt("tamper-test");
    const parts = encrypted.split(":");
    parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith("00") ? "ff" : "00");
    const tampered = parts.join(":");

    assert.throws(() => cryptoUtils.decrypt(tampered));
  });

  it("preserves Sui Ed25519 wallet address integrity across encrypt/decrypt", () => {
    process.env.ENCRYPTION_KEY_V2 = TEST_KEY_V2;
    process.env.ACTIVE_ENCRYPTION_KEY_VERSION = "2";

    const kp = new Ed25519Keypair();
    const expectedAddress = kp.getPublicKey().toSuiAddress();
    const encrypted = cryptoUtils.encrypt(kp.getSecretKey());
    const decrypted = cryptoUtils.decrypt(encrypted);
    const restored = Ed25519Keypair.fromSecretKey(decrypted);

    assert.equal(restored.getPublicKey().toSuiAddress(), expectedAddress);
  });

  it("rejects missing or unconfigured key versions", () => {
    process.env.ENCRYPTION_KEY_V1 = TEST_KEY_V1;
    assert.throws(() => cryptoUtils.decrypt("v99:00112233445566778899aabb:00112233445566778899aabbccddeeff:0011"), /ENCRYPTION_KEY_V99/);
    assert.throws(() => cryptoUtils.decrypt("invalid-format"), /Invalid encrypted text format/);
  });
});
