require("dotenv").config();
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const supabase = require("../src/database/supabaseClient");
const cryptoUtils = require("../src/utils/crypto");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const { Transaction } = require("@mysten/sui/transactions");
const { SuiGrpcClient } = require("@mysten/sui/grpc");

const EXPECTED_PUBLISHER = "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb";
const TARGET_SUZHI_ID = "user451467@suzhi";
const PAYLOAD_PATH = path.resolve(__dirname, "../../contracts/suzhi_coin/publish_payload.json");

function askConfirmation(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(promptText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function sanitizeError(err) {
  return err && err.message ? String(err.message).slice(0, 200) : "Unknown error";
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run");
  const network = process.env.SUI_NETWORK || "testnet";
  if (network !== "testnet") {
    console.error("Aborted: SUI_NETWORK must be 'testnet'.");
    process.exit(1);
  }

  if (!fs.existsSync(PAYLOAD_PATH)) {
    console.error("Aborted: publish_payload.json not found.");
    process.exit(1);
  }

  const payload = JSON.parse(fs.readFileSync(PAYLOAD_PATH, "utf8"));
  if (
    !Array.isArray(payload.modules) ||
    payload.modules.length === 0 ||
    !Array.isArray(payload.dependencies)
  ) {
    console.error("Aborted: Invalid publish_payload.json structure.");
    process.exit(1);
  }

  const { data: user, error: dbError } = await supabase
    .from("users")
    .select("suzhi_id, wallet_address, encrypted_private_key")
    .eq("suzhi_id", TARGET_SUZHI_ID)
    .single();

  if (dbError || !user) {
    console.error("Aborted: Failed to retrieve developer wallet record.");
    process.exit(1);
  }

  if (user.wallet_address !== EXPECTED_PUBLISHER) {
    console.error("Aborted: Stored wallet_address does not match expected publisher.");
    process.exit(1);
  }

  const baseUrl = process.env.SUI_RPC_URL || "https://fullnode.testnet.sui.io:443";
  const client = new SuiGrpcClient({ network: "testnet", baseUrl });

  const suiBal = await client.getBalance({ owner: EXPECTED_PUBLISHER, coinType: "0x2::sui::SUI" });
  const balanceMist = BigInt(suiBal?.balance?.balance ?? suiBal?.totalBalance ?? 0);
  if (balanceMist <= 0n) {
    console.error("Aborted: Insufficient SUI balance for gas.");
    process.exit(1);
  }

  const tx = new Transaction();
  tx.setSender(EXPECTED_PUBLISHER);
  const [upgradeCap] = tx.publish({
    modules: payload.modules,
    dependencies: payload.dependencies,
  });
  tx.transferObjects([upgradeCap], EXPECTED_PUBLISHER);

  const sim = await client.simulateTransaction({
    transaction: tx,
    include: { effects: true },
  });

  if (sim.$kind === "FailedTransaction") {
    console.error("Simulation failed:", sim.FailedTransaction?.effects?.status?.error || "Unknown");
    process.exit(1);
  }
  if (sim.$kind !== "Transaction") {
    console.error("Simulation returned unexpected response:", sim.$kind);
    process.exit(1);
  }
  console.log("Simulation: SUCCESS");

  const gasUsed = sim.Transaction?.effects?.gasUsed;
  const computationCost = BigInt(gasUsed?.computationCost || 0);
  const storageCost = BigInt(gasUsed?.storageCost || 0);
  const gasBudget = ((computationCost + storageCost) * 120n) / 100n;
  const RESERVE_MIST = 10_000_000n; // 0.01 SUI reserve

  if (gasBudget <= 0n) {
    console.error("Aborted: Invalid estimated gas budget.");
    process.exit(1);
  }
  if (balanceMist < gasBudget + RESERVE_MIST) {
    console.error("Aborted: Live SUI balance cannot cover gas budget + 0.01 SUI reserve.");
    process.exit(1);
  }
  tx.setGasBudget(gasBudget);

  console.log("=== Suzhi Coin Testnet Publication Summary ===");
  console.log("Network:", network);
  console.log("Publisher:", EXPECTED_PUBLISHER);
  console.log("Modules:", payload.modules.length);
  console.log("Dependencies:", payload.dependencies.length);
  console.log("SUI Balance (MIST):", balanceMist.toString());
  console.log("Gas Budget (MIST):", gasBudget.toString());

  if (isDryRun) {
    console.log("Dry-run complete. No key decrypted and no transaction signed.");
    process.exit(0);
  }

  const confirmation = await askConfirmation("Type PUBLISH to sign and execute on Testnet: ");
  if (confirmation !== "PUBLISH") {
    console.log("Publication cancelled by user.");
    process.exit(0);
  }

  // Re-verify live SUI balance immediately before decryption and signing
  const latestBal = await client.getBalance({ owner: EXPECTED_PUBLISHER, coinType: "0x2::sui::SUI" });
  const latestMist = BigInt(latestBal?.balance?.balance ?? latestBal?.totalBalance ?? 0);
  if (latestMist < gasBudget + RESERVE_MIST) {
    console.error("Aborted: Latest SUI balance cannot cover gas budget + 0.01 SUI reserve.");
    process.exit(1);
  }

  let decryptedKey = null;
  let keypair = null;
  try {
    decryptedKey = cryptoUtils.decrypt(user.encrypted_private_key);
    keypair = Ed25519Keypair.fromSecretKey(decryptedKey);
  } finally {
    decryptedKey = null;
  }

  if (keypair.getPublicKey().toSuiAddress() !== EXPECTED_PUBLISHER) {
    throw new Error("Derived signing address does not match expected publisher.");
  }

  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
    include: { effects: true, objectTypes: true },
  });

  if (result.$kind === "FailedTransaction") {
    console.error(
      "Transaction failed:",
      result.FailedTransaction?.effects?.status?.error || "Unknown error",
    );
    process.exit(1);
  }

  const txData = result.Transaction;
  console.log("Publication Digest:", txData.digest);

  const objectTypes = txData.objectTypes || {};
  const changed = txData.effects?.changedObjects || [];
  let ownerCapId = null;
  let upgradeCapId = null;

  for (const obj of changed) {
    if (obj.idOperation !== "Created") continue;
    const typeStr = objectTypes[obj.objectId] || obj.outputState || "Unknown";
    console.log(`Created: ${obj.objectId} (${typeStr})`);
    if (typeStr.includes("::admin::OwnerCap")) ownerCapId = obj.objectId;
    if (typeStr.includes("::package::UpgradeCap")) upgradeCapId = obj.objectId;
  }

  for (const [label, objId] of [
    ["OwnerCap", ownerCapId],
    ["UpgradeCap", upgradeCapId],
  ]) {
    if (objId) {
      const objRes = await client.getObject({ objectId: objId, include: { owner: true } });
      console.log(`${label} (${objId}) owner:`, JSON.stringify(objRes?.object?.owner));
    }
  }
}

main().catch((err) => {
  console.error("Execution error:", sanitizeError(err));
  process.exit(1);
});
