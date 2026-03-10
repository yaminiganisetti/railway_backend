const mongoose = require("mongoose");

const DIFFICULTY = ["easy", "medium", "hard"];
const LANGUAGES = ["en", "te", "hi"];
const OPTION_KEYS = ["A", "B", "C", "D"];

const optionSchema = new mongoose.Schema(
  {
    key: { type: String, enum: OPTION_KEYS, required: true },
    text: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    exam: { type: String, required: true, trim: true, index: true },
    year: { type: Number, required: true, index: true },
    subject: { type: String, required: true, trim: true, index: true },
    topic: { type: String, required: true, trim: true, index: true },
    questionText: { type: String, required: true, trim: true },
    options: {
      type: [optionSchema],
      validate: {
        validator: (opts) => Array.isArray(opts) && opts.length === 4,
        message: "Exactly 4 options required",
      },
    },
    correctAnswer: {
      type: String,
      enum: OPTION_KEYS,
      required: true,
    },
    explanation: { type: String, required: true, trim: true },
    difficulty: { type: String, enum: DIFFICULTY, required: true, index: true },
    language: { type: String, enum: LANGUAGES, required: true, index: true },
  },
  { timestamps: true }
);

questionSchema.index({ exam: 1, year: -1, subject: 1, difficulty: 1, language: 1 });

module.exports = mongoose.model("Question", questionSchema);
