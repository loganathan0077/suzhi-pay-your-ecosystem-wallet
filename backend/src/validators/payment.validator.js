const Joi = require("joi");

exports.createIntentSchema = Joi.object({
  senderSuzhiId: Joi.string()
    .pattern(/^SZ-\d{8}$/)
    .required(),
  receiverSuzhiId: Joi.string()
    .pattern(/^SZ-\d{8}$/)
    .required(),
  amount: Joi.number().integer().min(1).max(100000000).required(),
  qrType: Joi.string().valid("personal", "merchant").optional(),
});

exports.executeIntentSchema = Joi.object({
  intentId: Joi.string()
    .pattern(/^PI-\d+$/)
    .required(),
  authProof: Joi.string().required(),
});
