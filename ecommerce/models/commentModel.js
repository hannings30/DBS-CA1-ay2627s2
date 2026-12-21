const { query } = require("../config/database");

const createComment = async (reviewId, memberId, parentCommentId, commentText) => {
  const result = await query(
    `SELECT public.create_comment(
       $1::INTEGER,
       $2::INTEGER,
       $3::INTEGER,
       $4::TEXT
     ) AS comment_id`,
    [reviewId, memberId, parentCommentId, commentText]
  );

  return result.rows[0].commentId;
};

const deleteComment = async (commentId, memberId) => {
  const result = await query(
    "SELECT public.delete_comment($1::INTEGER, $2::INTEGER) AS comment_id",
    [commentId, memberId]
  );

  return result.rows[0].commentId;
};

module.exports = { createComment, deleteComment };
