const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    examType: { type: String, required: true, trim: true },
    vacancyCount: { type: Number, default: 0 },
    applyStart: { type: Date },
    applyEnd: { type: Date },
    examDate: { type: Date },
    officialLink: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
