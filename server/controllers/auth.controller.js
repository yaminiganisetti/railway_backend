const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { storeSession, storeOTP } = require("../services/sessionService");
const { sendOTPEmail } = require("../services/emailService");
const { sendOTPSMS } = require("../services/smsservice");

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

async function register(req, res) {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Missing fields" });
  }

  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ message: "Email already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, phone, passwordHash });

  return res.status(201).json({ message: "Registered", userId: user._id });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Missing fields" });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signToken(user);
  await storeSession(user._id.toString(), {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    issuedAt: new Date().toISOString(),
  });

  return res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
}

async function sendOtpEmailCode(req, res) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  await storeOTP(email, otp);
  const result = await sendOTPEmail(email, otp);

  return res.json({
    success: result.success,
    message: result.success ? "OTP email sent" : "OTP email could not be sent",
    data: result,
  });
}

async function sendOtpSmsCode(req, res) {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ message: "Phone is required" });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  await storeOTP(phone, otp);
  const result = await sendOTPSMS(phone, otp);

  return res.json({
    success: result.success,
    message: result.success ? "OTP SMS sent" : "OTP SMS could not be sent",
    data: result,
  });
}

module.exports = {
  register,
  login,
  sendOtpEmailCode,
  sendOtpSmsCode,
  signToken,
};
