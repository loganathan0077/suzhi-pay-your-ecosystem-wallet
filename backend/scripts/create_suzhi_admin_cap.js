require("dotenv").config();
const readline = require("readline");
const supabase = require("../src/database/supabaseClient");
const cryptoUtils = require("../src/utils/crypto");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const { Transaction } = require("@mysten/sui/transactions");
const { SuiGrpcClient } = require("@mysten/sui/grpc");

const PACKAGE_ID = "0xa1cbd4481ad4c7389a9126833a5771b04ddb95ad6ba0573d5e84abdb81d3046f";
const DEVELOPER_WALLET = "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb";
const OWNER_CAP_ID = "0x4761756ccb093b9dbff6dc6a88209d05ea5555d58703df220fc4c8f7cc974166";
const TARGET_SUZHI_ID = "user451467@suzhi";
const RESERVE_MIST = 10_000_000n;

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

async function getObjectWithRetry(client, objectId, include, maxRetries = 3) {
  let lastErr = null;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await client.getObject({ objectId, include });
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw lastErr;
}

async function main() {
  const network = process.env.SUI_NETWORK || "testnet";
  if (network !== "testnet") {
    console.error("Aborted: SUI_NETWORK must be 'testnet'.");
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
  if (user.wallet_address !== DEVELOPER_WALLET) {
    console.error("Aborted: Stored wallet_address does not match expected developer wallet.");
    process.exit(1);
  }

  const baseUrl = process.env.SUI_RPC_URL || "https://fullnode.testnet.sui.io:443";
  const client = new SuiGrpcClient({ network: "testnet", baseUrl });

  // 1. Verify OwnerCap type & ownership
  const ownerCapRes = await getObjectWithRetry(client, OWNER_CAP_ID, { owner: true });
  const ownerCapObj = ownerCapRes?.object;
  if (!ownerCapObj || ownerCapObj.type !== `${PACKAGE_ID}::admin::OwnerCap`) {
    console.error("Aborted: OwnerCap type mismatch.");
    process.exit(1);
  }
  if (ownerCapObj.owner?.AddressOwner !== DEVELOPER_WALLET) {
    console.error("Aborted: OwnerCap is not owned by the developer wallet.");
    process.exit(1);
  }

  // 2. Abort if developer wallet already owns an AdminCap for this package
  const ownedAdmins = await client.listOwnedObjects({
    owner: DEVELOPER_WALLET,
    type: `${PACKAGE_ID}::admin::AdminCap`,
  });
  if ((ownedAdmins?.objects || []).length > 0) {
    console.error(
      `Aborted: Developer wallet already owns an AdminCap (${ownedAdmins.objects[0].objectId}).`,
    );
    process.exit(1);
  }

  const suiBal = await client.getBalance({ owner: DEVELOPER_WALLET, coinType: "0x2::sui::SUI" });
  const balanceMist = BigInt(suiBal?.balance?.balance ?? suiBal?.totalBalance ?? 0);

  const tx = new Transaction();
  tx.setSender(DEVELOPER_WALLET);
  tx.moveCall({
    target: `${PACKAGE_ID}::admin::create_admin`,
    arguments: [tx.object(OWNER_CAP_ID), tx.pure.address(DEVELOPER_WALLET)],
  });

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

  if (gasBudget <= 0n || balanceMist < gasBudget + RESERVE_MIST) {
    console.error("Aborted: Insufficient SUI balance for gas budget + reserve.");
    process.exit(1);
  }
  tx.setGasBudget(gasBudget);

  console.log("=== Create SUZHI AdminCap Summary ===");
  console.log("Network:", network);
  console.log("Package:", PACKAGE_ID);
  console.log("OwnerCap:", OWNER_CAP_ID);
  console.log("Recipient:", DEVELOPER_WALLET);
  console.log("SUI Balance (MIST):", balanceMist.toString());
  console.log("Gas Budget (MIST):", gasBudget.toString());

  const confirmation = await askConfirmation("Type CREATE ADMIN to sign and execute on Testnet: ");
  if (confirmation !== "CREATE ADMIN") {
    console.log("Cancelled by user.");
    process.exit(0);
  }

  let decryptedKey = null;
  let keypair = null;
  try {
    decryptedKey = cryptoUtils.decrypt(user.encrypted_private_key);
    keypair = Ed25519Keypair.fromSecretKey(decryptedKey);
  } finally {
    decryptedKey = null;
  }

  if (keypair.getPublicKey().toSuiAddress() !== DEVELOPER_WALLET) {
    throw new Error("Derived signing address does not match expected developer wallet.");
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

  const digest = result.Transaction.digest;
  console.log("Transaction Digest:", digest);

  try {
    await client.waitForTransaction({ digest });
    const txRes = await client.getTransaction({
      digest,
      include: { effects: true, objectTypes: true },
    });
    if (txRes.$kind !== "Transaction" || !txRes.Transaction?.effects?.status?.success) {
      throw new Error("Transaction effects did not report success.");
    }

    const objectTypes = txRes.Transaction.objectTypes || {};
    const changed = txRes.Transaction.effects.changedObjects || [];
    let adminCapId = null;

    for (const obj of changed) {
      if (obj.idOperation === "Created") {
        const typeStr = objectTypes[obj.objectId] || obj.outputState || "Unknown";
        console.log(`Created: ${obj.objectId} (${typeStr})`);
        if (typeStr === `${PACKAGE_ID}::admin::AdminCap`) {
          adminCapId = obj.objectId;
        }
      }
    }

    if (!adminCapId) {
      throw new Error("AdminCap was not found in created objects.");
    }

    const adminCapRes = await getObjectWithRetry(client, adminCapId, { owner: true });
    const actualOwner = adminCapRes?.object?.owner?.AddressOwner;
    console.log(`AdminCap (${adminCapId}) owner: ${actualOwner}`);
    if (actualOwner !== DEVELOPER_WALLET) {
      throw new Error("AdminCap owner does not match developer wallet.");
    }
  } catch (postErr) {
    console.error(`Post-submission verification error for digest ${digest}:`, sanitizeError(postErr));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Execution error:", sanitizeError(err));
  process.exit(1);
});
