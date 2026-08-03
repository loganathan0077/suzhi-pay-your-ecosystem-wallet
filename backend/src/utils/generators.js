function generateTxnId() {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(1000 + Math.random() * 9000);
    return `TXN-${date}${random}`;
}

function generateSuzhiId() {
    const random = Math.floor(100000 + Math.random() * 900000);
    return `user${random}@suzhi`;
}

module.exports = { generateTxnId, generateSuzhiId };