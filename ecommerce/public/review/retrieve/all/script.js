document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  loadReviews();
});

async function loadReviews() {
  const message = document.getElementById("message");

  try {
    const response = await fetch("/api/review/mine", {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await response.json();

    if (response.status === 401 || response.status === 403) {
      localStorage.clear();
      window.location.href = "/auth/login";
      return;
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not load your reviews.");
    }

    renderReviews(data.reviews);
    const result = new URLSearchParams(window.location.search).get("message");
    if (result === "updated" || result === "deleted") {
      const message = document.getElementById("message");
      message.textContent = result === "updated"
        ? "Your review was updated successfully."
        : "Your review was deleted successfully.";
      message.className = "message success";
      window.history.replaceState({}, "", window.location.pathname);
    }
  } catch (err) {
    document.getElementById("reviewCount").textContent = "Reviews could not be loaded.";
    message.textContent = err.message || "Could not load your reviews.";
    message.className = "message";
  }
}

function renderReviews(reviews) {
  const reviewList = document.getElementById("reviewList");
  const count = document.getElementById("reviewCount");
  reviewList.replaceChildren();
  count.textContent = `${reviews.length} review${reviews.length === 1 ? "" : "s"}`;

  if (reviews.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "You have not written any reviews yet.";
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

    const rating = document.createElement("span");
    rating.className = "review-rating";
    rating.textContent = `Rating: ${review.rating}/5`;

    const reviewId = document.createElement("span");
    reviewId.textContent = `Review #${review.reviewId}`;

    const updated = document.createElement("span");
    updated.textContent = `Updated ${new Date(review.updatedAt).toLocaleString("en-SG")}`;

    const text = document.createElement("p");
    text.className = "review-text";
    text.textContent = review.reviewText;

    const actions = document.createElement("div");
    actions.className = "review-actions";
    const editButton = document.createElement("a");
    editButton.className = "edit-button";
    editButton.textContent = "Edit review";
    editButton.href = `/review/update?id=${encodeURIComponent(review.reviewId)}`;
    const deleteButton = document.createElement("a");
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete review";
    deleteButton.href = `/review/delete?id=${encodeURIComponent(review.reviewId)}`;
    actions.append(editButton, deleteButton);

    meta.append(rating, reviewId, updated);
    card.append(title, meta, text, actions);
    reviewList.appendChild(card);
  });
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
