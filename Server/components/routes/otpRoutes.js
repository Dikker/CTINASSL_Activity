const express = require('express');
const router = express.Router();
const { sendOtp, verifyOtp } = require('../controller/OtpController');

router.post('/send', sendOtp);
router.post('/verify', verifyOtp);

module.exports = router;