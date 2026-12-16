require("dotenv").config();
const supabase = require("../src/database/supabaseClient");
const blockchain = require("../src/blockchain");

const TARGETS = [
  {
    suzhiId: "user451467@suzhi",
    expectedAddress: "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb",
  },
  {
    suzhiId: "user664756@suzhi",
    expectedAddress: "0x647a55acf67dfb586dd4ca315491f27be6faceb555da090f9f1f4093cae15157",
  },
];

async function verifyBalances() {
  if (process.env.BLOCKCHAIN_PROVIDER !== "sui") {
    console.error("Aborted: BLOCKCHAIN_PROVIDER must be 'sui'.");
    process.exit(1);
  }
  if (process.env.SUI_NETWORK !== "testnet") {
    console.error("Aborted: SUI_NETWORK must be 'testnet'.");
    process.exit(1);
  }

  const ids = TARGETS.map((t) => t.suzhiId);
  const { data: users, error } = await supabase
    .from("users")
    .select("suzhi_id, wallet_address")
    .in("suzhi_id", ids);

  if (error) {
    console.error("Supabase query error:", error.message);
    process.exit(1);
  }

  for (const target of TARGETS) {
    const row = (users || []).find((u) => u.suzhi_id === target.suzhiId);
    if (!row) {
      console.error(`Missing Supabase record for ${target.suzhiId}`);
      process.exit(1);
    }
    if (row.wallet_address !== target.expectedAddress) {
      console.error(`Address mismatch for ${target.suzhiId}`);
      process.exit(1);
    }

    const bal = await blockchain.getBalance(row.wallet_address);
    const formatted = bal?.balanceFormatted ?? bal?.formatted ?? String(bal);
    console.log(`${row.suzhi_id} | ${row.wallet_address} | ${formatted} SUZHI`);
  }
}

verifyBalances().catch((err) => {
  console.error("Verification failed:", err && err.message ? err.message : "Unknown error");
  process.exit(1);
});
