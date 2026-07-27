
require('dotenv').config();
const MockProvider = require('./MockProvider');
const SuiProvider = require('./SuiProvider');

const providerType = process.env.BLOCKCHAIN_PROVIDER || 'mock';

let activeProvider;
if (providerType === 'sui') {
    activeProvider = new SuiProvider();
    console.log('[BLOCKCHAIN] Running in SUI mode');
} else {
    activeProvider = new MockProvider();
    console.log('[BLOCKCHAIN] Running in MOCK mode');
}

module.exports = activeProvider;
