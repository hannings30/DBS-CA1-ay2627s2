document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }
  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  const reviewId = Number(new URLSearchParams(window.location.search).get("id"));
  if (!Number.isInteger(reviewId) || reviewId < 1) {
    showMessage("Choose a review from My Reviews first.", "error");
    document.getElementById("reviewForm").hidden = true;
    return;
  }
  loadReview(reviewId);
  document.getElementById("reviewForm").addEventListener("submit", (event) => saveReview(event, reviewId));
});

async function loadReview(reviewId) {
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
    if (!response.ok || !data.success) throw new Error(data.message || "Could not load this review.");
    const review = data.reviews.find((item) => Number(item.reviewId) === reviewId);
    if (!review) throw new Error("This review could not be found in your account.");
    document.getElementById("productName").textContent = review.productName;
    document.getElementById("rating").value = review.rating;
    document.getElementById("reviewText").value = review.reviewText;
  } catch (error) {
    showMessage(error.message || "Could not load this review.", "error");
    document.getElementById("reviewForm").hidden = true;
  }
}

async function saveReview(event, reviewId) {
  event.preventDefault();
  const button = document.getElementById("saveButton");
  button.disabled = true;
  try {
    const response = await fetch(`/api/review/${reviewId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        rating: Number(document.getElementById("rating").value),
        reviewText: document.getElementById("reviewText").value.trim(),
      }),
    });
    const data = await response.json();
    if (response.status === 401 || response.status === 403) {
      localStorage.clear();
      window.location.href = "/auth/login";
      return;
    }
    if (!response.ok || !data.success) throw new Error(data.message || "Could not update the review.");
    window.location.href = "/review/retrieve/all?message=updated";
  } catch (error) {
    showMessage(error.message || "Could not update the review.", "error");
  } finally {
    button.disabled = false;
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
