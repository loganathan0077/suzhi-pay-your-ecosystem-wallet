
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
router.get('/profile/:suzhiId', userController.getProfile);
router.get('/notifications/:suzhiId', userController.getNotifications);
router.get('/settings/:suzhiId', userController.getSettings);
router.put('/preferences/:suzhiId', userController.updatePreferences);
router.put('/security/:suzhiId', userController.updateSecurity);
module.exports = router;
