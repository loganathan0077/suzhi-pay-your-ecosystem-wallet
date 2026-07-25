
const express = require('express');
const router = express.Router();
const qrController = require('../controllers/qr.controller');
router.post('/resolve', qrController.resolveQr);
module.exports = router;
