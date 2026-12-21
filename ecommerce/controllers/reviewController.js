const reviewModel = require("../models/reviewModel");

const getMyReviews = async (req, res) => {
  try {
    const reviews = await reviewModel.getMemberReviews(req.user.id);
    return res.json({ success: true, reviews });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Could not load your reviews." });
  }
};

const getProductReviewThreads = async (req, res) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({ success: false, message: "Choose a valid product." });
  }

  try {
    const reviews = await reviewModel.getProductReviewThreads(productId);
    return res.json({ success: true, reviews });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Could not load the product reviews." });
  }
};

const updateReview = async (req, res) => {
  const reviewId = Number(req.params.id);
  const rating = Number(req.body.rating);
  const reviewText = typeof req.body.reviewText === "string" ? req.body.reviewText.trim() : "";

  if (!Number.isInteger(reviewId) || reviewId < 1) {
    return res.status(400).json({ success: false, message: "Choose a valid review." });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });
  }

  if (!reviewText) {
    return res.status(400).json({ success: false, message: "Review text cannot be empty." });
  }

  try {
    const updatedReviewId = await reviewModel.updateReview(reviewId, req.user.id, rating, reviewText);
    return res.json({ success: true, message: "Review updated successfully.", reviewId: updatedReviewId });
  } catch (err) {
    console.error(err);
    if (err.code === "P0001" || err.code === "23514") {
      return res.status(400).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Could not update the review." });
  }
};

const deleteReview = async (req, res) => {
  const reviewId = Number(req.params.id);

  if (!Number.isInteger(reviewId) || reviewId < 1) {
    return res.status(400).json({ success: false, message: "Choose a valid review." });
  }

  try {
    const deletedReviewId = await reviewModel.deleteReview(reviewId, req.user.id);
    return res.json({ success: true, message: "Review deleted successfully.", reviewId: deletedReviewId });
  } catch (err) {
    console.error(err);
    if (err.code === "P0001") {
      return res.status(403).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Could not delete the review." });
  }
};

const createReview = async (req, res) => {
  const memberId = req.user.id;
  const productId = Number(req.body.productId);
  const rating = Number(req.body.rating);
  const reviewText = typeof req.body.reviewText === "string" ? req.body.reviewText.trim() : "";

  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({ success: false, message: "Choose a valid product." });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });
  }

  if (!reviewText) {
    return res.status(400).json({ success: false, message: "Please enter your review." });
  }

  try {
    const reviewId = await reviewModel.createReview(memberId, productId, rating, reviewText);
    return res.status(201).json({ success: true, message: "Review submitted successfully.", reviewId });
  } catch (err) {
    console.error(err);
    if (err.code === "P0001" || err.code === "23514" || err.code === "23503") {
      return res.status(400).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Could not submit the review." });
  }
};

module.exports = { createReview, getMyReviews, getProductReviewThreads, updateReview, deleteReview };
