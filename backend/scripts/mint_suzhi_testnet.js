require("dotenv").config();
const readline = require("readline");
const supabase = require("../src/database/supabaseClient");
const cryptoUtils = require("../src/utils/crypto");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const { Transaction } = require("@mysten/sui/transactions");
const { SuiGrpcClient } = require("@mysten/sui/grpc");

const PACKAGE_ID = "0xa1cbd4481ad4c7389a9126833a5771b04ddb95ad6ba0573d5e84abdb81d3046f";
const COIN_TYPE = `${PACKAGE_ID}::suzhi::SUZHI`;
const TREASURY_ID = "0x9c10a9afb5051c5b5cc73699e73556471e64a8b5ca98e7bd75529d75eb14eacb";
const ADMIN_CAP_ID = "0xad54be13180b3ba36b8344e248c67b0bc944f3e3c75ac36d67c6d22123b4f013";
const DEVELOPER_WALLET = "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb";
const TARGET_SUZHI_ID = "user451467@suzhi";
const MINT_AMOUNT_BASE_UNITS = 1_000_000_000_000n; // 1,000 SUZHI (9 decimals)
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

function fmt9(v) {
  const s = v.toString().padStart(10, "0");
  const whole = s.slice(0, -9);
  const frac = s.slice(-9).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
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

  // Verify AdminCap type and ownership
  const adminCapRes = await getObjectWithRetry(client, ADMIN_CAP_ID, { owner: true });
  const adminCapObj = adminCapRes?.object;
  if (!adminCapObj || adminCapObj.type !== `${PACKAGE_ID}::admin::AdminCap`) {
    console.error("Aborted: AdminCap type mismatch.");
    process.exit(1);
  }
  if (adminCapObj.owner?.AddressOwner !== DEVELOPER_WALLET) {
    console.error("Aborted: AdminCap is not owned by the developer wallet.");
    process.exit(1);
  }

  // Verify Treasury type and shared status
  const treasuryRes = await getObjectWithRetry(client, TREASURY_ID, { owner: true });
  const treasuryObj = treasuryRes?.object;
  if (!treasuryObj || treasuryObj.type !== `${PACKAGE_ID}::treasury::Treasury<${COIN_TYPE}>`) {
    console.error("Aborted: Treasury type mismatch.");
    process.exit(1);
  }
  if (treasuryObj.owner?.$kind !== "Shared") {
    console.error("Aborted: Treasury is not a Shared object.");
    process.exit(1);
  }

  const suiBal = await client.getBalance({ owner: DEVELOPER_WALLET, coinType: "0x2::sui::SUI" });
  const suiMist = BigInt(suiBal?.balance?.balance ?? suiBal?.totalBalance ?? 0);

  const suzhiBalBefore = await client.getBalance({ owner: DEVELOPER_WALLET, coinType: COIN_TYPE });
  const suzhiBefore = BigInt(suzhiBalBefore?.balance?.balance ?? suzhiBalBefore?.totalBalance ?? 0);

  const tx = new Transaction();
  tx.setSender(DEVELOPER_WALLET);
  tx.moveCall({
    target: `${PACKAGE_ID}::treasury::mint`,
    typeArguments: [COIN_TYPE],
    arguments: [
      tx.object(ADMIN_CAP_ID),
      tx.object(TREASURY_ID),
      tx.pure.u64(MINT_AMOUNT_BASE_UNITS),
      tx.pure.address(DEVELOPER_WALLET),
    ],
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

  if (gasBudget <= 0n || suiMist < gasBudget + RESERVE_MIST) {
    console.error("Aborted: Insufficient SUI balance for gas budget + reserve.");
    process.exit(1);
  }
  tx.setGasBudget(gasBudget);

  console.log("=== Mint 1,000 SUZHI Summary ===");
  console.log("Network:", network);
  console.log("Recipient:", DEVELOPER_WALLET);
  console.log("Current SUZHI Balance:", fmt9(suzhiBefore), "SUZHI");
  console.log("Mint Amount: 1000 SUZHI (1000000000000 base units)");
  console.log("SUI Balance (MIST):", suiMist.toString());
  console.log("Gas Budget (MIST):", gasBudget.toString());

  const confirmation = await askConfirmation("Type MINT 1000 SUZHI to sign and execute on Testnet: ");
  if (confirmation !== "MINT 1000 SUZHI") {
    console.log("Minting cancelled by user.");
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
    include: { effects: true },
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
      include: { effects: true },
    });
    if (txRes.$kind !== "Transaction" || txRes.Transaction?.effects?.status?.success !== true) {
      throw new Error(`Transaction effects did not report success for digest ${digest}`);
    }

    const suzhiBalAfter = await client.getBalance({ owner: DEVELOPER_WALLET, coinType: COIN_TYPE });
    const suzhiAfter = BigInt(suzhiBalAfter?.balance?.balance ?? suzhiBalAfter?.totalBalance ?? 0);
    if (suzhiAfter - suzhiBefore !== MINT_AMOUNT_BASE_UNITS) {
      console.error(
        `Balance delta mismatch for digest ${digest}: before=${fmt9(suzhiBefore)}, after=${fmt9(suzhiAfter)}`,
      );
      process.exit(1);
    }

    console.log("Minted Amount: 1000 SUZHI");
    console.log("Recipient:", DEVELOPER_WALLET);
    console.log("Final SUZHI Balance:", fmt9(suzhiAfter), "SUZHI");
  } catch (postErr) {
    console.error(`Post-submission verification error for digest ${digest}:`, sanitizeError(postErr));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Execution error:", sanitizeError(err));
  process.exit(1);
});
