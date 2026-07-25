const gasManager = require('../treasury/gas.manager');
const treasury = require('../treasury/wallet.setup');
const env = require('../config/env');

const treasuryStats = { totalSponsoredTxns: 1250, totalGasSpentToday: 2500000, totalGasSpentThisMonth: 85000000 };

exports.getTreasuryStatus = async (req, res) => {
    try {
        const { currentGasBalance, lastGasCheckTime } = gasManager.state;
        let health = "Healthy";
        if (currentGasBalance < env.GAS_ALERT_THRESHOLD) health = "Warning";
        if (currentGasBalance < env.GAS_MINIMUM_BALANCE) health = "Critical";

        res.json({
            success: true,
            wallets: {
                gasWalletAddress: treasury.gasWallet.getPublicKey().toSuiAddress(),
                gasBalance: currentGasBalance,
                tokenReserveAddress: treasury.tokenReserve.getPublicKey().toSuiAddress(),
                tokenReserveBalance: "1000000000",
                foundationAddress: treasury.foundation.getPublicKey().toSuiAddress(),
                foundationBalance: "500000000"
            },
            health: health,
            lastGasCheckTime: lastGasCheckTime,
            stats: treasuryStats
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};