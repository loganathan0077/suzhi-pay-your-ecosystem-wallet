const mockDatabase = {
    users: {
        "SZ-10000001": {
            name: "Customer A",
            status: "active",
            blockchainAddress: "0xab83fab8cfc57222dc1242337cb65a2102ef572e603a052377ba2fbbe9b89ffd",
            encryptedPrivateKey: "mock_encrypted_key_sender"
        },
        "SZ-10000002": {
            name: "Merchant Coffee Shop",
            status: "active",
            blockchainAddress: "0xe71da989818ff1eae6da223b61aac762647795fbfac76718ff0e4f010cfd2ad0",
            encryptedPrivateKey: "mock_encrypted_key_receiver"
        }
    },
    transactions: []
};
module.exports = mockDatabase;