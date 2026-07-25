const app = require('./app');
const env = require('./config/env');
const gasManager = require('./treasury/gas.manager');
const treasury = require('./treasury/wallet.setup');

// Start background workers
gasManager.startGasMonitor();

app.listen(env.PORT, () => {
    console.log(`Suzhi Modular Backend running on port ${env.PORT}`);
    console.log(`Admin Gas Wallet Address: ${treasury.gasWallet.getPublicKey().toSuiAddress()}`);
});