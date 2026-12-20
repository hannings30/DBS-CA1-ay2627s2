const { query } = require("../config/database");

const createReview = async (memberId, productId, rating, reviewText) => {
  const result = await query(
    `SELECT public.create_review(
       $1::INTEGER,
       $2::INTEGER,
       $3::SMALLINT,
       $4::TEXT
     ) AS review_id`,
    [memberId, productId, rating, reviewText]
  );

  return result.rows[0].reviewId;
};

const getMemberReviews = async (memberId) => {
  const result = await query(
    "SELECT * FROM public.get_reviews($1::INTEGER)",
    [memberId]
  );

  return result.rows;
};

const updateReview = async (reviewId, memberId, rating, reviewText) => {
  const result = await query(
    `SELECT public.update_review(
       $1::INTEGER,
       $2::INTEGER,
       $3::SMALLINT,
       $4::TEXT
     ) AS review_id`,
    [reviewId, memberId, rating, reviewText]
  );

  return result.rows[0].reviewId;
};

const deleteReview = async (reviewId, memberId) => {
  const result = await query(
    "SELECT public.delete_review($1::INTEGER, $2::INTEGER) AS review_id",
    [reviewId, memberId]
  );

  return result.rows[0].reviewId;
};

module.exports = { createReview, getMemberReviews, updateReview, deleteReview };
