const suiClient = require("../blockchain/sui.client");
const treasury = require("./wallet.setup");
const env = require("../config/env");

const state = {
  isGasSponsorshipActive: true,
  currentGasBalance: 0,
  lastGasCheckTime: null,
  gasMonitorStatus: "unknown",
};

async function checkGasBalance(clientOverride) {
  try {
    const address = treasury.gasWallet.getPublicKey().toSuiAddress();
    const client = clientOverride || (await suiClient.getSuiGrpcClient());
    const res = await client.getBalance({
      owner: address,
      coinType: "0x2::sui::SUI",
    });
    const rawBalance = res?.balance?.balance ?? res?.totalBalance ?? "0";
    const parsed = parseInt(rawBalance, 10);
    state.currentGasBalance = Number.isNaN(parsed) ? 0 : parsed;
    state.lastGasCheckTime = new Date().toISOString();
    state.gasMonitorStatus = "ok";

    if (state.currentGasBalance < env.GAS_ALERT_THRESHOLD) {
      console.error(
        `[ALERT] Gas Wallet is critically low! Balance: ${state.currentGasBalance} MIST`,
      );
    }
    state.isGasSponsorshipActive =
      state.currentGasBalance > env.GAS_MINIMUM_BALANCE;
  } catch (error) {
    state.gasMonitorStatus = "unavailable";
    console.error("Failed to monitor gas balance:", error.message || error);
  }
}

function startGasMonitor() {
  return setInterval(() => {
    checkGasBalance();
  }, env.GAS_CHECK_INTERVAL);
}

module.exports = { state, checkGasBalance, startGasMonitor };
