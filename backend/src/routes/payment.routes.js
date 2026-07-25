
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');

router.post('/intent', paymentController.createIntent);
router.post('/execute', paymentController.executeIntent);
router.get('/history/:suzhiId', paymentController.getHistory);

module.exports = router;
