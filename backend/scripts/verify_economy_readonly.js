require("dotenv").config();
const economyService = require("../src/services/economy.service");

async function runReadOnlyChecks() {
  const overview = await economyService.getOverview();
  console.log("Overview blockchain connected:", overview.blockchain.connected ? "PASS" : "FAIL");
  console.log("Total supply:", overview.blockchain.totalSupply);

  const wallets = await economyService.getWallets({ page: 1, limit: 5 });
  console.log("Wallets fetched:", wallets.wallets.length);

  const txs = await economyService.getTransactions({ page: 1, limit: 5 });
  console.log("Transactions fetched:", txs.transactions.length);

  const treasury = await economyService.getTreasury();
  console.log("Treasury lowGasWarning:", treasury.lowGasWarning);

  const merchants = await economyService.getMerchants();
  console.log("MerchantRegistry connected:", merchants.registryConnected ? "PASS" : "FAIL");
}

runReadOnlyChecks().catch((err) => {
  console.error("Read-only integration check failed:", err.message);
  process.exit(1);
});
