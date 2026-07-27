require('dotenv').config();
module.exports = {\n  SUPABASE_URL: process.env.SUPABASE_URL,\n  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    PORT: process.env.PORT || 3001,
    GAS_ALERT_THRESHOLD: parseInt(process.env.GAS_ALERT_THRESHOLD || '5000000000', 10),
    GAS_MINIMUM_BALANCE: parseInt(process.env.GAS_MINIMUM_BALANCE || '10000000', 10),
    GAS_CHECK_INTERVAL: parseInt(process.env.GAS_CHECK_INTERVAL || '600000', 10),
    GAS_WALLET_KEY: process.env.GAS_WALLET_KEY,
    TOKEN_RESERVE_KEY: process.env.TOKEN_RESERVE_KEY,
    FOUNDATION_KEY: process.env.FOUNDATION_KEY
};