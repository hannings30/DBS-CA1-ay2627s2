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

const getProductReviewThreads = async (productId) => {
  const reviewResult = await query(
    `SELECT r.id AS review_id,
            r.product_id,
            r.member_id AS review_member_id,
            m.username AS review_author,
            p.name AS product_name,
            r.rating,
            r.review_text,
            r.created_at,
            r.updated_at
     FROM public.review AS r
     JOIN public.member AS m ON m.id = r.member_id
     JOIN public.product AS p ON p.id = r.product_id
     WHERE r.product_id = $1
     ORDER BY r.created_at DESC, r.id DESC`,
    [productId]
  );

  return Promise.all(reviewResult.rows.map(async (review) => {
    const commentResult = await query(
      "SELECT * FROM public.get_comments($1::INTEGER)",
      [review.reviewId]
    );

    return { ...review, comments: commentResult.rows };
  }));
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

module.exports = { createReview, getMemberReviews, getProductReviewThreads, updateReview, deleteReview };
