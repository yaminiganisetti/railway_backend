const mongoose = require("mongoose");

const PLANS = ["Free", "Monthly", "Quarterly", "Annual"];
const STATUS = ["active", "expired", "cancelled"];

const subscriptionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    plan: { type: String, enum: PLANS, required: true, default: "Free" },
    startDate: { type: Date, required: true, default: Date.now },
    endDate: { type: Date },
    paymentId: { type: String, trim: true },
    status: { type: String, enum: STATUS, default: "active" },
  },
  { timestamps: true }
);

subscriptionSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model("Subscription", subscriptionSchema);
