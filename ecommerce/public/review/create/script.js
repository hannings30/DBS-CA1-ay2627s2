document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const productId = localStorage.getItem("selectedProductId");

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  if (!productId) {
    window.location.href = "/product/retrieve";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  document.getElementById("productName").textContent = localStorage.getItem("selectedProductName") || `Product ${productId}`;
  document.getElementById("reviewForm").addEventListener("submit", submitReview);
});

async function submitReview(event) {
  event.preventDefault();

  const message = document.getElementById("message");
  const submitButton = document.getElementById("submitButton");
  const reviewText = document.getElementById("reviewText").value.trim();

  if (!reviewText) {
    showMessage(message, "Please enter your review.", "error");
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Submitting...";
  message.className = "message hidden";

  try {
    const response = await fetch("/api/review/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        productId: Number(localStorage.getItem("selectedProductId")),
        rating: Number(document.getElementById("rating").value),
        reviewText,
      }),
    });
    const data = await response.json();

    if (response.status === 401 || response.status === 403) {
      localStorage.clear();
      window.location.href = "/auth/login";
      return;
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not submit the review.");
    }

    showMessage(message, `Your review was submitted successfully. Review ID: ${data.reviewId}`, "success");
    document.getElementById("reviewForm").reset();
  } catch (err) {
    showMessage(message, err.message || "Could not submit the review.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Submit Review";
  }
}

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
