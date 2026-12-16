require("dotenv").config();
const fs = require("fs");
const {
  decryptBackup,
  verifyBackupRecords,
  validateBackupPassword,
  promptHiddenPassword,
} = require("../src/utils/backupCrypto");

async function runVerify() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: node scripts/verify_wallet_backup.js <path-to-backup.enc>");
    process.exit(1);
  }

  const backupPassword =
    process.env.BACKUP_PASSWORD || (await promptHiddenPassword("Enter BACKUP_PASSWORD: "));

  try {
    validateBackupPassword(backupPassword, process.env.ENCRYPTION_KEY);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const content = fs.readFileSync(filePath, "utf8");
  const payload = decryptBackup(content, backupPassword);
  const { allPassed, results } = verifyBackupRecords(payload.records || []);

  console.log(`Backup records: ${results.length}`);
  for (const r of results) {
    console.log(`${r.suzhi_id}: ${r.passed ? "PASS" : "FAIL"}`);
  }

  process.exit(allPassed ? 0 : 1);
}

if (require.main === module) {
  runVerify();
}
