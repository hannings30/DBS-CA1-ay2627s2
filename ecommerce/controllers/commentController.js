const commentModel = require("../models/commentModel");

const createComment = async (req, res) => {
  const reviewId = Number(req.body.reviewId);
  const parentCommentId = req.body.parentCommentId === null || req.body.parentCommentId === undefined
    ? null
    : Number(req.body.parentCommentId);
  const commentText = typeof req.body.commentText === "string" ? req.body.commentText.trim() : "";

  if (!Number.isInteger(reviewId) || reviewId < 1) {
    return res.status(400).json({ success: false, message: "Choose a valid review." });
  }

  if (parentCommentId !== null && (!Number.isInteger(parentCommentId) || parentCommentId < 1)) {
    return res.status(400).json({ success: false, message: "Choose a valid parent comment." });
  }

  if (!commentText) {
    return res.status(400).json({ success: false, message: "Comment text cannot be empty." });
  }

  try {
    const commentId = await commentModel.createComment(reviewId, req.user.id, parentCommentId, commentText);
    return res.status(201).json({ success: true, message: "Comment added successfully.", commentId });
  } catch (err) {
    console.error(err);
    if (err.code === "P0001" || err.code === "23503" || err.code === "23514") {
      return res.status(400).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Could not add the comment." });
  }
};

const deleteComment = async (req, res) => {
  const commentId = Number(req.params.id);
  if (!Number.isInteger(commentId) || commentId < 1) {
    return res.status(400).json({ success: false, message: "Choose a valid comment." });
  }

  try {
    const deletedCommentId = await commentModel.deleteComment(commentId, req.user.id);
    return res.json({ success: true, message: "Comment deleted successfully.", commentId: deletedCommentId });
  } catch (err) {
    console.error(err);
    if (err.code === "P0001") {
      return res.status(400).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Could not delete the comment." });
  }
};

module.exports = { createComment, deleteComment };
