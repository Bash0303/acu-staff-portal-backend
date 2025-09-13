const express = require('express');
const {
  registerStaff,
  loginStaff,
  loginAdmin
} = require('../controllers/authController');

const router = express.Router();

router.post('/register', registerStaff);
router.post('/staff-login', loginStaff);
router.post('/admin-login', loginAdmin);

module.exports = router;