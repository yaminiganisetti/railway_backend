const User = require("../models/user");
const Question = require("../models/question");
const Test = require("../models/test");
const Notification = require("../models/notification");
const Subscription = require("../models/subscription");
const ForumPost = require("../models/forumPost");
const ForumComment = require("../models/forumComment");

function getPagination(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function sanitizeUser(user) {
  if (!user) return null;
  const data = user.toObject ? user.toObject() : user;
  delete data.passwordHash;
  return data;
}

async function getAllUsers(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const users = await User.find({})
    .select("-passwordHash")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await User.countDocuments();

  return res.json({
    success: true,
    count: users.length,
    data: users,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function getUserById(req, res) {
  const user = await User.findById(req.params.id).select("-passwordHash");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.json({ success: true, data: user });
}

async function updateUserRole(req, res) {
  const { role } = req.body;
  const allowedRoles = ["user", "admin", "content_creator", "moderator"];

  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  if (req.user.sub === req.params.id && role !== "admin") {
    return res.status(400).json({ message: "Admin cannot demote themselves here" });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select("-passwordHash");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json({
    success: true,
    message: "User role updated successfully",
    data: { _id: user._id, role: user.role },
  });
}

async function updateUserStatus(req, res) {
  const { isActive } = req.body;
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be boolean" });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive },
    { new: true, runValidators: true }
  ).select("-passwordHash");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json({
    success: true,
    message: "User status updated successfully",
    data: { _id: user._id, isActive: user.isActive },
  });
}

async function deleteUser(req, res) {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.json({ success: true, message: "User deleted successfully" });
}

async function getAdminStats(_req, res) {
  const [
    totalUsers,
    totalStudents,
    totalAdmins,
    totalQuestions,
    totalTests,
    totalNotifications,
    totalSubscriptions,
    activeSubscriptions,
    totalForumPosts,
    totalForumComments,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "admin" }),
    Question.countDocuments(),
    Test.countDocuments(),
    Notification.countDocuments(),
    Subscription.countDocuments(),
    Subscription.countDocuments({ status: "active" }),
    ForumPost.countDocuments(),
    ForumComment.countDocuments(),
  ]);

  return res.json({
    success: true,
    data: {
      totalUsers,
      totalStudents,
      totalAdmins,
      totalQuestions,
      totalTests,
      totalNotifications,
      totalSubscriptions,
      activeSubscriptions,
      totalForumPosts,
      totalForumComments,
    },
  });
}

async function createQuestionAsAdmin(req, res) {
  const question = await Question.create({ ...req.body, createdBy: req.user.sub });
  return res.status(201).json({
    success: true,
    message: "Question created successfully",
    data: question,
  });
}

async function updateQuestionAsAdmin(req, res) {
  const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!question) {
    return res.status(404).json({ message: "Question not found" });
  }
  return res.json({
    success: true,
    message: "Question updated successfully",
    data: question,
  });
}

async function deleteQuestionAsAdmin(req, res) {
  const question = await Question.findByIdAndDelete(req.params.id);
  if (!question) {
    return res.status(404).json({ message: "Question not found" });
  }
  return res.json({ success: true, message: "Question deleted successfully" });
}

async function createTestAsAdmin(req, res) {
  const payload = { ...req.body, createdBy: req.user.sub };
  if (Array.isArray(payload.questions)) {
    payload.totalQuestions = payload.questions.length;
  }
  const test = await Test.create(payload);
  return res.status(201).json({
    success: true,
    message: "Test created successfully",
    data: test,
  });
}

async function updateTestAsAdmin(req, res) {
  const payload = { ...req.body };
  if (Array.isArray(payload.questions)) {
    payload.totalQuestions = payload.questions.length;
  }
  const test = await Test.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  });
  if (!test) {
    return res.status(404).json({ message: "Test not found" });
  }
  return res.json({ success: true, message: "Test updated successfully", data: test });
}

async function deleteTestAsAdmin(req, res) {
  const test = await Test.findByIdAndDelete(req.params.id);
  if (!test) {
    return res.status(404).json({ message: "Test not found" });
  }
  return res.json({ success: true, message: "Test deleted successfully" });
}

async function createNotificationAsAdmin(req, res) {
  const notification = await Notification.create(req.body);
  return res.status(201).json({
    success: true,
    message: "Notification created successfully",
    data: notification,
  });
}

async function updateNotificationAsAdmin(req, res) {
  const notification = await Notification.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }
  return res.json({
    success: true,
    message: "Notification updated successfully",
    data: notification,
  });
}

async function deleteNotificationAsAdmin(req, res) {
  const notification = await Notification.findByIdAndDelete(req.params.id);
  if (!notification) {
    return res.status(404).json({ message: "Notification not found" });
  }
  return res.json({ success: true, message: "Notification deleted successfully" });
}

async function getAllSubscriptions(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.plan) filter.plan = req.query.plan;

  const subscriptions = await Subscription.find(filter)
    .populate("user", "name email role subscriptionPlan")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await Subscription.countDocuments(filter);

  return res.json({
    success: true,
    count: subscriptions.length,
    data: subscriptions,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function getSubscriptionById(req, res) {
  const subscription = await Subscription.findById(req.params.id).populate(
    "user",
    "name email role subscriptionPlan"
  );
  if (!subscription) {
    return res.status(404).json({ message: "Subscription not found" });
  }
  return res.json({ success: true, data: subscription });
}

async function getForumPostsForModeration(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.flagged === "true") filter.isFlagged = true;

  const posts = await ForumPost.find(filter)
    .populate("author", "name email role")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await ForumPost.countDocuments(filter);

  return res.json({
    success: true,
    count: posts.length,
    data: posts,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function getForumCommentsForModeration(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.flagged === "true") filter.isFlagged = true;

  const comments = await ForumComment.find(filter)
    .populate("author", "name email role")
    .populate("post", "title")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await ForumComment.countDocuments(filter);

  return res.json({
    success: true,
    count: comments.length,
    data: comments,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function deleteForumPostByAdmin(req, res) {
  const post = await ForumPost.findByIdAndDelete(req.params.id);
  if (!post) {
    return res.status(404).json({ message: "Forum post not found" });
  }
  return res.json({ success: true, message: "Forum post deleted successfully" });
}

async function deleteForumCommentByAdmin(req, res) {
  const comment = await ForumComment.findByIdAndDelete(req.params.id);
  if (!comment) {
    return res.status(404).json({ message: "Forum comment not found" });
  }
  return res.json({ success: true, message: "Forum comment deleted successfully" });
}

module.exports = {
  getAllUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  deleteUser,
  getAdminStats,
  createQuestionAsAdmin,
  updateQuestionAsAdmin,
  deleteQuestionAsAdmin,
  createTestAsAdmin,
  updateTestAsAdmin,
  deleteTestAsAdmin,
  createNotificationAsAdmin,
  updateNotificationAsAdmin,
  deleteNotificationAsAdmin,
  getAllSubscriptions,
  getSubscriptionById,
  getForumPostsForModeration,
  getForumCommentsForModeration,
  deleteForumPostByAdmin,
  deleteForumCommentByAdmin,
};
