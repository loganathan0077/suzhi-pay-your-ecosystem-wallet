require("dotenv").config();
const fs = require("fs");
const path = require("path");
const supabase = require("../src/database/supabaseClient");
const {
  encryptBackup,
  validateBackupPassword,
  promptHiddenPassword,
} = require("../src/utils/backupCrypto");

function parseEncryptionVersion(encryptedPrivateKey) {
  const match = /^v(\d+):/.exec(encryptedPrivateKey || "");
  return match ? Number.parseInt(match[1], 10) : 1;
}

async function runBackup() {
  const backupPassword =
    process.env.BACKUP_PASSWORD || (await promptHiddenPassword("Enter BACKUP_PASSWORD: "));

  try {
    validateBackupPassword(backupPassword, process.env.ENCRYPTION_KEY);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const { data: users, error } = await supabase
    .from("users")
    .select("suzhi_id, wallet_address, encrypted_private_key")
    .not("wallet_address", "is", null)
    .not("encrypted_private_key", "is", null);

  if (error) {
    console.error("Supabase query error:", error.message);
    process.exit(1);
  }

  const records = (users || []).map((u) => ({
    suzhi_id: u.suzhi_id,
    wallet_address: u.wallet_address,
    encrypted_private_key: u.encrypted_private_key,
    encryption_version: parseEncryptionVersion(u.encrypted_private_key),
  }));

  const payload = {
    exported_at: new Date().toISOString(),
    network: process.env.SUI_NETWORK || "testnet",
    record_count: records.length,
    records,
  };

  const encrypted = encryptBackup(payload, backupPassword);
  const backupsDir = path.resolve(__dirname, "../backups");
  fs.mkdirSync(backupsDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outPath = path.join(backupsDir, `wallets-backup-${stamp}.enc`);
  fs.writeFileSync(outPath, encrypted, { encoding: "utf8", mode: 0o600 });

  console.log(`Backup created: ${outPath} (${records.length} wallet records)`);
}

if (require.main === module) {
  runBackup();
}

module.exports = {
  validateBackupPassword,
  promptHiddenPassword,
  parseEncryptionVersion,
};
