const express = require('express');
const router = express.Router();
const { register, login, getProfile } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authValidation } = require('../validators/validators');
const validate = require('../middleware/validate');

router.post('/register', authValidation.register, validate, register);
router.post('/login', authValidation.login, validate, login);
router.get('/profile', authenticate, getProfile);

module.exports = router;