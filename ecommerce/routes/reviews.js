const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

router.get("/mine", verifyToken, reviewController.getMyReviews);
router.get("/product/:productId", verifyToken, reviewController.getProductReviewThreads);
router.post("/create", verifyToken, reviewController.createReview);
router.put("/:id", verifyToken, reviewController.updateReview);
router.delete("/:id", verifyToken, reviewController.deleteReview);

module.exports = router;
