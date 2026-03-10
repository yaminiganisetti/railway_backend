const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["user", "admin", "content_creator", "moderator"],
      default: "user",
    },
    isActive: { type: Boolean, default: true },
    subscriptionPlan: {
      type: String,
      enum: ["free", "monthly", "quarterly", "annual"],
      default: "free",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
