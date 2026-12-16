require("dotenv").config();
const supabase = require("../src/database/supabaseClient");
const cryptoUtils = require("../src/utils/crypto");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");

/**
 * Read-only wallet integrity verification script.
 * - Validates ENCRYPTION_KEY format
 * - Decrypts existing encrypted_private_key records in memory
 * - Derives public Sui addresses and compares with stored wallet_address
 * - Never prints secrets or modifies database records
 */
async function verifyWalletIntegrity() {
  const key = process.env.ENCRYPTION_KEY || "";
  const isHex64 = /^[0-9a-fA-F]{64}$/.test(key);
  const isUtf8_32 = Buffer.byteLength(key, "utf8") === 32;
  const keyValid = isHex64 || isUtf8_32;

  console.log(`Environment key format: ${keyValid ? "PASS" : "FAIL"}`);
  if (!keyValid) {
    process.exit(1);
  }

  const { data: users, error } = await supabase
    .from("users")
    .select("suzhi_id, wallet_address, encrypted_private_key")
    .not("encrypted_private_key", "is", null);

  if (error) {
    console.error("Supabase query error:", error.message);
    process.exit(1);
  }

  if (!users || users.length === 0) {
    console.log("No encrypted wallet records found.");
    process.exit(0);
  }

  let allPassed = true;

  for (const user of users) {
    let decrypted = null;
    let passed = false;
    try {
      decrypted = cryptoUtils.decrypt(user.encrypted_private_key);
      const keypair = Ed25519Keypair.fromSecretKey(decrypted);
      const derivedAddress = keypair.getPublicKey().toSuiAddress();
      passed = derivedAddress === user.wallet_address;
    } catch {
      passed = false;
    } finally {
      decrypted = null;
    }

    if (!passed) {
      allPassed = false;
    }
    console.log(`${user.suzhi_id}: ${passed ? "PASS" : "FAIL"}`);
  }

  process.exit(allPassed ? 0 : 1);
}

verifyWalletIntegrity();
