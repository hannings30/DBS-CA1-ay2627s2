let currentMemberId;
let currentProductId;

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  currentProductId = Number(new URLSearchParams(window.location.search).get("productId"));
  currentMemberId = Number(localStorage.getItem("memberId"));

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  if (!Number.isInteger(currentProductId) || currentProductId < 1) {
    window.location.href = "/product/retrieve";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  document.getElementById("productName").textContent = localStorage.getItem("selectedProductName") || "Product Reviews";
  loadReviewThreads();
});

async function loadReviewThreads() {
  try {
    const response = await fetch(`/api/review/product/${currentProductId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await response.json();

    if (response.status === 401 || response.status === 403) {
      localStorage.clear();
      window.location.href = "/auth/login";
      return;
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not load product reviews.");
    }

    renderReviewThreads(data.reviews);
  } catch (err) {
    document.getElementById("reviewCount").textContent = "Reviews could not be loaded.";
    showMessage(err.message || "Could not load product reviews.", "error");
  }
}

function renderReviewThreads(reviews) {
  const reviewList = document.getElementById("reviewList");
  reviewList.replaceChildren();
  document.getElementById("reviewCount").textContent = `${reviews.length} review${reviews.length === 1 ? "" : "s"}`;

  if (reviews.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "There are no reviews for this product yet.";
    reviewList.appendChild(empty);
    return;
  }

  reviews.forEach((review) => {
    const card = document.createElement("article");
    card.className = "review-card";

    const title = document.createElement("h2");
    title.textContent = review.productName;
    const meta = document.createElement("div");
    meta.className = "review-meta";
    const author = document.createElement("span");
    author.textContent = `By ${review.reviewAuthor}`;
    const rating = document.createElement("span");
    rating.className = "rating";
    rating.textContent = `Rating: ${review.rating}/5`;
    const date = document.createElement("span");
    date.textContent = `Updated ${new Date(review.updatedAt).toLocaleString("en-SG")}`;
    meta.append(author, rating, date);

    const reviewText = document.createElement("p");
    reviewText.className = "review-text";
    reviewText.textContent = review.reviewText;

    const commentSection = document.createElement("section");
    commentSection.className = "comment-section";
    const commentHeading = document.createElement("h3");
    commentHeading.textContent = `Comments (${review.comments.length})`;
    commentSection.appendChild(commentHeading);

    const commentList = document.createElement("div");
    const childrenByParent = new Map();
    review.comments.forEach((comment) => {
      const parentKey = comment.parentCommentId === null ? "root" : String(comment.parentCommentId);
      if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, []);
      childrenByParent.get(parentKey).push(comment);
    });

    const rootComments = childrenByParent.get("root") || [];
    if (rootComments.length === 0) {
      const emptyComments = document.createElement("p");
      emptyComments.className = "comment-empty";
      emptyComments.textContent = "No comments yet.";
      commentList.appendChild(emptyComments);
    }

    rootComments.forEach((comment) => {
      commentList.appendChild(renderComment(review, comment, childrenByParent));
    });
    commentSection.appendChild(commentList);

    if (currentMemberId !== Number(review.reviewMemberId)) {
      const addCommentButton = document.createElement("button");
      addCommentButton.type = "button";
      addCommentButton.className = "action-button";
      addCommentButton.textContent = "Add a comment";
      addCommentButton.addEventListener("click", () => showCommentForm(commentSection, review.reviewId, null));
      commentSection.appendChild(addCommentButton);
    }

    card.append(title, meta, reviewText, commentSection);
    reviewList.appendChild(card);
  });
}

function renderComment(review, comment, childrenByParent) {
  const node = document.createElement("article");
  node.className = "comment-node";

  const meta = document.createElement("div");
  meta.className = "comment-meta";
  const username = document.createElement("span");
  username.textContent = comment.memberUsername;
  const date = document.createElement("span");
  date.textContent = new Date(comment.createdAt).toLocaleString("en-SG");
  meta.append(username, date);

  const text = document.createElement("p");
  text.className = "comment-text";
  text.textContent = comment.commentText;
  node.append(meta, text);

  const replies = childrenByParent.get(String(comment.commentId)) || [];
  const actions = document.createElement("div");
  actions.className = "comment-actions";

  const isReviewAuthor = currentMemberId === Number(review.reviewMemberId);
  const isCommentAuthor = Number(comment.memberId) === currentMemberId;
  const canReply = !isReviewAuthor || Number(comment.memberId) !== Number(review.reviewMemberId);

  if (canReply) {
    const replyButton = document.createElement("button");
    replyButton.type = "button";
    replyButton.className = "action-button";
    replyButton.textContent = "Reply";
    replyButton.addEventListener("click", () => showCommentForm(node, review.reviewId, comment.commentId));
    actions.appendChild(replyButton);
  }

  if (isCommentAuthor && replies.length === 0) {
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "action-button delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteComment(comment.commentId));
    actions.appendChild(deleteButton);
  }

  if (actions.childElementCount > 0) node.appendChild(actions);

  replies.forEach((reply) => {
    node.appendChild(renderComment(review, reply, childrenByParent));
  });

  return node;
}

function showCommentForm(parentElement, reviewId, parentCommentId) {
  if (parentElement.querySelector(":scope > .composer")) return;

  const form = document.createElement("form");
  form.className = "composer";
  const textArea = document.createElement("textarea");
  textArea.required = true;
  textArea.maxLength = 2000;
  textArea.placeholder = parentCommentId === null ? "Write your comment..." : "Write your reply...";

  const buttons = document.createElement("div");
  buttons.className = "composer-actions";
  const submitButton = document.createElement("button");
  submitButton.type = "submit";
  submitButton.className = "action-button";
  submitButton.textContent = parentCommentId === null ? "Post comment" : "Post reply";
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "cancel-button";
  cancelButton.textContent = "Cancel";
  cancelButton.addEventListener("click", () => form.remove());
  buttons.append(submitButton, cancelButton);
  form.append(textArea, buttons);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submitButton.disabled = true;
    try {
      const response = await fetch("/api/comment/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ reviewId, parentCommentId, commentText: textArea.value.trim() }),
      });
      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.clear();
        window.location.href = "/auth/login";
        return;
      }
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not add the comment.");
      }

      await loadReviewThreads();
      showMessage(parentCommentId === null ? "Comment added successfully." : "Reply added successfully.", "success");
    } catch (err) {
      showMessage(err.message || "Could not add the comment.", "error");
      submitButton.disabled = false;
    }
  });

  parentElement.appendChild(form);
  textArea.focus();
}

async function deleteComment(commentId) {
  const confirmed = window.confirm("Delete this comment?");
  if (!confirmed) return;

  try {
    const response = await fetch(`/api/comment/${commentId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await response.json();

    if (response.status === 401 || (response.status === 403 && data.message === "Invalid or expired token.")) {
      localStorage.clear();
      window.location.href = "/auth/login";
      return;
    }
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not delete the comment.");
    }

    await loadReviewThreads();
    showMessage("Comment deleted successfully.", "success");
  } catch (err) {
    showMessage(err.message || "Could not delete the comment.", "error");
  }
}

function showMessage(text, type) {
  const message = document.getElementById("message");
  message.textContent = text;
  message.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
