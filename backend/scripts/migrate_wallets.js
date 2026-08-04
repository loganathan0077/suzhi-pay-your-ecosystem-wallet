require("dotenv").config();
const supabase = require("../src/database/supabaseClient");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const cryptoUtils = require("../src/utils/crypto");

async function migrateWallets() {
  console.log("Starting wallet migration for existing users...");

  // Fetch users who don't have an encrypted_private_key
  const { data: users, error: fetchError } = await supabase
    .from("users")
    .select("suzhi_id, phone_number")
    .is("encrypted_private_key", null);

  if (fetchError) {
    console.error("Error fetching users:", fetchError);
    process.exit(1);
  }

  if (!users || users.length === 0) {
    console.log("No users found requiring wallet migration.");
    process.exit(0);
  }

  console.log(`Found ${users.length} users requiring wallets. Migrating...`);

  let successCount = 0;

  for (const user of users) {
    try {
      const keypair = new Ed25519Keypair();
      const walletAddress = keypair.getPublicKey().toSuiAddress();
      const encryptedPrivateKey = cryptoUtils.encrypt(keypair.getSecretKey());

      const { error: updateError } = await supabase
        .from("users")
        .update({
          wallet_address: walletAddress,
          encrypted_private_key: encryptedPrivateKey,
        })
        .eq("suzhi_id", user.suzhi_id);

      if (updateError) {
        console.error(`Failed to migrate user ${user.suzhi_id}:`, updateError);
      } else {
        console.log(`Successfully generated wallet for user ${user.suzhi_id}: ${walletAddress}`);
        successCount++;
      }
    } catch (err) {
      console.error(`Error processing user ${user.suzhi_id}:`, err);
    }
  }

  console.log(
    `Migration complete. Successfully migrated ${successCount} out of ${users.length} users.`,
  );
  process.exit(0);
}

migrateWallets();
