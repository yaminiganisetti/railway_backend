const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");
const asyncHandler = require("../utils/asyncHandler");
const {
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
} = require("../controllers/adminController");

const router = express.Router();

router.get("/users", requireAuth, requireRole("admin"), asyncHandler(getAllUsers));
router.get("/users/:id", requireAuth, requireRole("admin"), asyncHandler(getUserById));
router.put("/users/:id/role", requireAuth, requireRole("admin"), asyncHandler(updateUserRole));
router.put("/users/:id/status", requireAuth, requireRole("admin"), asyncHandler(updateUserStatus));
router.delete("/users/:id", requireAuth, requireRole("admin"), asyncHandler(deleteUser));

router.get("/stats", requireAuth, requireRole("admin"), asyncHandler(getAdminStats));

router.post(
  "/questions",
  requireAuth,
  requireRole("admin", "content_creator"),
  asyncHandler(createQuestionAsAdmin)
);
router.put(
  "/questions/:id",
  requireAuth,
  requireRole("admin", "content_creator"),
  asyncHandler(updateQuestionAsAdmin)
);
router.delete(
  "/questions/:id",
  requireAuth,
  requireRole("admin", "content_creator"),
  asyncHandler(deleteQuestionAsAdmin)
);

router.post(
  "/tests",
  requireAuth,
  requireRole("admin", "content_creator"),
  asyncHandler(createTestAsAdmin)
);
router.put(
  "/tests/:id",
  requireAuth,
  requireRole("admin", "content_creator"),
  asyncHandler(updateTestAsAdmin)
);
router.delete(
  "/tests/:id",
  requireAuth,
  requireRole("admin", "content_creator"),
  asyncHandler(deleteTestAsAdmin)
);

router.post(
  "/notifications",
  requireAuth,
  requireRole("admin"),
  asyncHandler(createNotificationAsAdmin)
);
router.put(
  "/notifications/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(updateNotificationAsAdmin)
);
router.delete(
  "/notifications/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(deleteNotificationAsAdmin)
);

router.get(
  "/subscriptions",
  requireAuth,
  requireRole("admin"),
  asyncHandler(getAllSubscriptions)
);
router.get(
  "/subscriptions/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(getSubscriptionById)
);

router.get(
  "/forum/posts",
  requireAuth,
  requireRole("admin", "moderator"),
  asyncHandler(getForumPostsForModeration)
);
router.get(
  "/forum/comments",
  requireAuth,
  requireRole("admin", "moderator"),
  asyncHandler(getForumCommentsForModeration)
);
router.delete(
  "/forum/posts/:id",
  requireAuth,
  requireRole("admin", "moderator"),
  asyncHandler(deleteForumPostByAdmin)
);
router.delete(
  "/forum/comments/:id",
  requireAuth,
  requireRole("admin", "moderator"),
  asyncHandler(deleteForumCommentByAdmin)
);

module.exports = router;
