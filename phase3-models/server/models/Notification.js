const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    examType: { type: String, required: true, trim: true },
    vacancyCount: { type: Number, default: 0 },
    applyStart: { type: Date },
    applyEnd: { type: Date },
    examDate: { type: Date },
    officialLink: {
      type: String,
      trim: true,
      validate: {
        validator: (v) => /^https?:\/\/\S+/i.test(v),
        message: "Invalid URL",
      },
    },
    postedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

notificationSchema.index({ examType: 1, postedAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
