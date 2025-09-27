const express = require('express');
const userController = require('../controllers/userController');

const router = express.Router();

// Public routes
router.post('/register', userController.register);
router.post('/login', userController.login);

// User routes
router.get('/', userController.getAllUsers);
router.get('/:id', userController.getUserById);
router.get('/:id/activity', userController.getUserWithActivity);
router.put('/:id', userController.updateProfile);

module.exports = router;