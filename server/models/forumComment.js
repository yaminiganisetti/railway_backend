const mongoose = require("mongoose");

const forumCommentSchema = new mongoose.Schema(
  {
    content: { type: String, required: true, trim: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "ForumPost", required: true },
    isHidden: { type: Boolean, default: false },
    isFlagged: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ForumComment", forumCommentSchema);
