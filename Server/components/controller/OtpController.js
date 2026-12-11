const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Otp = require('../model/otpModel');

const OTP_EXPIRY_MINUTES = 5;
const MAX_VERIFY_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 15;

const inFlightOtps = new Set();

function generateOtpCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

function createMailTransporter() {
  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

async function dispatchEmailOtp(email, code, purpose) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('Email service is not configured on the server.');
  }

  const transporter = createMailTransporter();

  await transporter.sendMail({
    from: `"PARADOX STORE" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `${code} is your PARADOX verification code`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; border: 1px solid #1a1a1a; padding: 28px; color: #111111;">
        <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #666666; margin: 0 0 8px;">
          PARADOX // SECURITY VERIFICATION
        </p>
        <h2 style="margin: 0 0 16px; font-size: 20px; letter-spacing: 1px;">
          ONE-TIME PASSWORD
        </h2>
        <p style="font-size: 14px; line-height: 1.5; margin: 0 0 20px;">
          Use the 6-digit code below to complete your <strong>${purpose}</strong> verification:
        </p>
        <div style="background: #111111; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 16px; margin-bottom: 20px;">
          ${code}
        </div>
        <p style="font-size: 12px; color: #555555; margin: 0;">
          This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you did not request this code, ignore this message.
        </p>
      </div>
    `,
  });
}

const sendOtp = async (req, res) => {
  const { email, purpose = 'verification' } = req.body;

  if (!email || !String(email).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Email address is required for Email OTP.',
    });
  }

  const target = String(email).trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
    return res.status(400).json({
      success: false,
      message: 'Enter a valid email address.',
    });
  }

  const lockKey = `${target}:${purpose}`;

  if (inFlightOtps.has(lockKey)) {
    return res.status(200).json({
      success: true,
      message: `Verification code sent to ${target}.`,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    });
  }

  inFlightOtps.add(lockKey);

  try {
    const existingOtp = await Otp.findOne({ target, purpose });
    if (existingOtp && existingOtp.expiresAt.getTime() > Date.now()) {
      const issuedAt =
        existingOtp.expiresAt.getTime() - OTP_EXPIRY_MINUTES * 60 * 1000;
      if (Date.now() - issuedAt < RESEND_COOLDOWN_SECONDS * 1000) {
        return res.status(200).json({
          success: true,
          message: `Verification code sent to ${target}.`,
          expiresInSeconds: Math.ceil(
            (existingOtp.expiresAt.getTime() - Date.now()) / 1000
          ),
        });
      }
    }

    const code = generateOtpCode();
    const codeHash = hashOtp(code);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await Otp.findOneAndUpdate(
      { target, purpose },
      {
        target,
        channel: 'email',
        purpose,
        codeHash,
        attempts: 0,
        expiresAt,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await dispatchEmailOtp(target, code, purpose);

    return res.status(200).json({
      success: true,
      message: `Verification code sent to ${target}.`,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to send verification code.',
    });
  } finally {
    inFlightOtps.delete(lockKey);
  }
};

const verifyOtp = async (req, res) => {
  try {
    const { email, purpose = 'verification', code } = req.body;

    const target = String(email || '').trim().toLowerCase();
    const cleanCode = String(code || '').replace(/\D/g, '');

    if (!target || cleanCode.length !== 6) {
      return res.status(400).json({
        success: false,
        message: 'Enter the 6-digit verification code.',
      });
    }

    const record = await Otp.findOne({ target, purpose });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No active OTP found. Please request a new code.',
      });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await Otp.deleteOne({ _id: record._id });
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
      await Otp.deleteOne({ _id: record._id });
      return res.status(429).json({
        success: false,
        message: 'Too many invalid attempts. Please request a new code.',
      });
    }

    if (record.codeHash !== hashOtp(cleanCode)) {
      record.attempts += 1;
      await record.save();
      const remaining = MAX_VERIFY_ATTEMPTS - record.attempts;
      return res.status(400).json({
        success: false,
        message:
          remaining > 0
            ? `Invalid verification code. ${remaining} attempt(s) remaining.`
            : 'Too many invalid attempts. Please request a new code.',
      });
    }

    await Otp.deleteOne({ _id: record._id });

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to verify OTP.',
      error: error.message,
    });
  }
};

module.exports = {
  sendOtp,
  verifyOtp,
};