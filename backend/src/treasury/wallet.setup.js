const { Ed25519Keypair } = require('@mysten/sui.js/keypairs/ed25519');
const env = require('../config/env');

function loadKeypair(key) {
    if (key) return Ed25519Keypair.fromSecretKey(Buffer.from(key, 'base64'));
    return new Ed25519Keypair();
}
const treasury = {
    gasWallet: loadKeypair(env.GAS_WALLET_KEY),
    tokenReserve: loadKeypair(env.TOKEN_RESERVE_KEY),
    foundation: loadKeypair(env.FOUNDATION_KEY)
};
module.exports = treasury;