const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const {
  register,
  login,
  sendOtpEmailCode,
  sendOtpSmsCode,
} = require("../controllers/auth.controller");
const { requireAuth } = require("../middleware/auth.middleware");
const User = require("../models/User");

const router = express.Router();

router.post("/register", asyncHandler(register));
router.post("/login", asyncHandler(login));
router.post("/send-otp/email", asyncHandler(sendOtpEmailCode));
router.post("/send-otp/sms", asyncHandler(sendOtpSmsCode));

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.sub).select("_id name email phone role");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({ user });
  })
);

module.exports = router;
