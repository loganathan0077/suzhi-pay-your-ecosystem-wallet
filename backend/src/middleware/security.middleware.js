const helmet = require('helmet');
const cors = require('cors');
const express = require('express');
module.exports = (app) => {
    app.use(helmet());
    app.use(cors({ origin: '*' }));
    app.use(express.json({ limit: '10kb' }));
};