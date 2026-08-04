const Joi = require("joi");

exports.requestOtpSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)
    .required()
    .messages({ "string.pattern.base": "Invalid phone number format" }),
});

exports.verifyOtpSchema = Joi.object({
  phone: Joi.string().required(),
  otp: Joi.string().length(6).required(),
});

exports.refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
});
