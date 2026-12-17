const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

router.get("/mine", verifyToken, reviewController.getMyReviews);
router.post("/create", verifyToken, reviewController.createReview);
router.put("/:id", verifyToken, reviewController.updateReview);

module.exports = router;
