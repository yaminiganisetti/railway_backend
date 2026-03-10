const mongoose = require("mongoose");

const mockTestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    exam: { type: String, required: true, trim: true },
    duration: { type: Number, required: true, min: 1 },
    totalQuestions: { type: Number, default: 0 },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true }],
    negativeMarking: { type: Number, default: 0.25, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

mockTestSchema.pre("validate", function (next) {
  if (Array.isArray(this.questions)) {
    this.totalQuestions = this.questions.length;
  }
  next();
});

mockTestSchema.index({ exam: 1, createdAt: -1 });

module.exports = mongoose.model("MockTest", mockTestSchema);
