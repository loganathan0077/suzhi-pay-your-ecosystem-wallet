let clientPromise = null;

async function getSuiGrpcClient() {
  if (!clientPromise) {
    const network = process.env.SUI_NETWORK || "testnet";
    const fallbackUrl =
      network === "testnet"
        ? "https://fullnode.testnet.sui.io:443"
        : "https://fullnode.mainnet.sui.io:443";
    const baseUrl = process.env.SUI_RPC_URL || fallbackUrl;

    clientPromise = import("@mysten/sui/grpc").then(({ SuiGrpcClient }) => {
      return new SuiGrpcClient({ baseUrl, network });
    });
  }
  return clientPromise;
}

module.exports = { getSuiGrpcClient };
