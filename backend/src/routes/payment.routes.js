
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const validate = require('../middleware/validate');
const { createIntentSchema, executeIntentSchema } = require('../validators/payment.validator');

router.post('/intent', validate(createIntentSchema), paymentController.createIntent);
router.post('/execute', validate(executeIntentSchema), paymentController.executeIntent);
router.get('/history/:suzhiId', paymentController.getHistory);

module.exports = router;
