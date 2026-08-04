const { SuiClient } = require("@mysten/sui.js/client");
const suiClient = new SuiClient({ url: "https://fullnode.testnet.sui.io:443" });
module.exports = suiClient;
