const mockDatabase = require('../database/mockDb');

exports.getBalance = async (req, res) => {
    try {
        const { suzhiId } = req.params;
        const user = mockDatabase.users[suzhiId];

        if (!user) {
            return res.status(404).json({ success: false, error: "Suzhi ID not found." });
        }
        await new Promise(resolve => setTimeout(resolve, 500));
        res.json({ success: true, balance: "1000" }); 
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};