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
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "edit-button";
    editButton.textContent = "Edit review";
    editButton.addEventListener("click", () => showEditForm(card, review));
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete review";
    deleteButton.addEventListener("click", () => deleteReview(review.reviewId));
    actions.append(editButton, deleteButton);

    meta.append(rating, reviewId, updated);
    card.append(title, meta, text, actions);
    reviewList.appendChild(card);
  });
}

function showEditForm(card, review) {
  if (card.querySelector(".review-edit-form")) return;

  const form = document.createElement("form");
  form.className = "review-edit-form";

  const ratingLabel = document.createElement("label");
  ratingLabel.textContent = "Rating";
  const ratingSelect = document.createElement("select");
  ratingSelect.required = true;
  for (let value = 5; value >= 1; value -= 1) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = `${value} / 5`;
    ratingSelect.appendChild(option);
  }
  ratingSelect.value = review.rating;

  const textLabel = document.createElement("label");
  textLabel.textContent = "Review text";
  const textArea = document.createElement("textarea");
  textArea.rows = 4;
  textArea.required = true;
  textArea.maxLength = 2000;
  textArea.value = review.reviewText;

  const formMessage = document.createElement("p");
  formMessage.className = "edit-message hidden";

  const buttons = document.createElement("div");
  buttons.className = "edit-actions";
  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "edit-button";
  saveButton.textContent = "Save changes";
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "cancel-button";
  cancelButton.textContent = "Cancel";
  cancelButton.addEventListener("click", () => form.remove());
  buttons.append(saveButton, cancelButton);

  form.append(ratingLabel, ratingSelect, textLabel, textArea, formMessage, buttons);
  card.appendChild(form);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    saveButton.disabled = true;

    try {
      const response = await fetch(`/api/review/${review.reviewId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ rating: Number(ratingSelect.value), reviewText: textArea.value.trim() }),
      });
      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        localStorage.clear();
        window.location.href = "/auth/login";
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not update the review.");
      }

      await loadReviews();
      showPageMessage("Your review was updated successfully.", "success");
    } catch (err) {
      formMessage.textContent = err.message || "Could not update the review.";
      formMessage.className = "edit-message error";
    } finally {
      saveButton.disabled = false;
    }
  });
}

function showPageMessage(text, type) {
  const message = document.getElementById("message");
  message.textContent = text;
  message.className = `message ${type}`;
}

async function deleteReview(reviewId) {
  const confirmed = window.confirm("Delete this review? Its comments will also be deleted.");
  if (!confirmed) return;

  try {
    const response = await fetch(`/api/review/${reviewId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await response.json();

    if (response.status === 401) {
      localStorage.clear();
      window.location.href = "/auth/login";
      return;
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not delete the review.");
    }

    await loadReviews();
    showPageMessage("Your review was deleted successfully.", "success");
  } catch (err) {
    showPageMessage(err.message || "Could not delete the review.", "error");
  }
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
