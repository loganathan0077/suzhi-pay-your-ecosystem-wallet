const suiClient = require('../blockchain/sui.client');
const treasury = require('./wallet.setup');
const env = require('../config/env');

const state = {
    isGasSponsorshipActive: true,
    currentGasBalance: 0,
    lastGasCheckTime: null
};

function startGasMonitor() {
    setInterval(async () => {
        try {
            const address = treasury.gasWallet.getPublicKey().toSuiAddress();
            const balance = await suiClient.getBalance({ owner: address, coinType: '0x2::sui::SUI' });
            state.currentGasBalance = parseInt(balance.totalBalance, 10);
            state.lastGasCheckTime = new Date().toISOString();
            
            if (state.currentGasBalance < env.GAS_ALERT_THRESHOLD) {
                console.error(`[ALERT] Gas Wallet is critically low! Balance: ${state.currentGasBalance} MIST`);
            }
            state.isGasSponsorshipActive = state.currentGasBalance > env.GAS_MINIMUM_BALANCE; 
        } catch (error) {
            console.error("Failed to monitor gas balance:", error);
        }
    }, env.GAS_CHECK_INTERVAL);
}
module.exports = { state, startGasMonitor };