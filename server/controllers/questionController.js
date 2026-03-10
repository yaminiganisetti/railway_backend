const cacheTTL = require("../utils/cacheTTL");
const cacheKeys = require("../utils/cacheKeys");
const {
  getOrSetCache,
  deleteByPattern,
} = require("../services/cacheService");

let Question;
try {
  Question = require("../models/question");
} catch (_error) {
  Question = null;
}

function ensureQuestionModel() {
  if (!Question) {
    const error = new Error("Question model is not available in this server app");
    error.statusCode = 501;
    throw error;
  }
}

async function getQuestions(req, res) {
  ensureQuestionModel();

  const filters = { ...req.query };
  const key = cacheKeys.questionListKey(filters);
  const result = await getOrSetCache(key, cacheTTL.QUESTIONS_LIST, async () => {
    return Question.find(filters).sort({ createdAt: -1 }).lean();
  });

  return res.json({ source: result.fromCache ? "cache" : "db", data: result.data });
}

async function createQuestion(req, res) {
  ensureQuestionModel();
  const question = await Question.create(req.body);
  await deleteByPattern("questions:list:*");
  return res.status(201).json({ data: question });
}

async function updateQuestion(req, res) {
  ensureQuestionModel();
  const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!question) {
    return res.status(404).json({ message: "Question not found" });
  }

  await deleteByPattern("questions:list:*");
  return res.json({ data: question });
}

async function deleteQuestion(req, res) {
  ensureQuestionModel();
  const question = await Question.findByIdAndDelete(req.params.id);

  if (!question) {
    return res.status(404).json({ message: "Question not found" });
  }

  await deleteByPattern("questions:list:*");
  return res.json({ message: "Question deleted" });
}

module.exports = {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
