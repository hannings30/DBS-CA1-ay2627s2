let allProducts = [];

document.addEventListener("DOMContentLoaded", () => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }
  loadProducts();
});

async function loadProducts() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      allProducts = data.products;
      renderProducts(allProducts);
    } else {
      showError(data.message);
    }
  } catch (err) {
    showError("Failed to load products. Please try again.");
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filter.</p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const stockClass = p.stockQuantity === 0 ? "out" : p.stockQuantity < 20 ? "low" : "";
    const stockLabel = p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} in stock`;
    const encodedProductName = encodeURIComponent(p.name).replace(/'/g, "%27");
    return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <div class="product-image-placeholder">🍶</div>
          <span class="product-type-badge">${escapeHtml(p.productType || "Bottle")}</span>
        </div>
        <div class="product-body">
          <div class="product-name">${escapeHtml(p.name)}</div>
          <div class="product-description">${escapeHtml(p.description || "No description available.")}</div>
          <div class="product-country">🌏 Made in ${escapeHtml(p.country || "N/A")}</div>
          <div class="product-meta">
            <span class="product-price">S$${parseFloat(p.unitPrice).toFixed(2)}</span>
            <span class="product-stock ${stockClass}">${stockLabel}</span>
          </div>
          <button class="btn-review" onclick="goToReview(${p.id}, '${encodedProductName}')">
            ✍️ Write a Review
          </button>
          <button class="btn-discussion" onclick="goToProductReviews(${p.id}, '${encodedProductName}')">
            Read Reviews and Comments
          </button>
          <section class="product-discussion hidden" id="discussion-${p.id}" aria-live="polite"></section>
        </div>
      </div>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function filterProducts() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = !category || p.productType === category;
    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") filtered.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price-desc") filtered.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function goToReview(productId, productName) {
  localStorage.setItem("selectedProductId", productId);
  localStorage.setItem("selectedProductName", decodeURIComponent(productName));
  window.location.href = "/review/create";
}

async function goToProductReviews(productId, productName) {
  const panel = document.getElementById(`discussion-${productId}`);
  if (!panel.classList.contains("hidden")) {
    panel.classList.add("hidden");
    return;
  }

  panel.classList.remove("hidden");
  panel.textContent = "Loading reviews and comments...";
  panel.dataset.productName = decodeURIComponent(productName);

  try {
    const response = await fetch(`/api/review/product/${productId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await response.json();
    if (response.status === 401 || response.status === 403) {
      localStorage.clear();
      window.location.href = "/auth/login";
      return;
    }
    if (!response.ok || !data.success) throw new Error(data.message || "Could not load reviews.");
    renderProductDiscussion(panel, data.reviews);
  } catch (error) {
    panel.textContent = error.message || "Could not load reviews and comments.";
  }
}

function renderProductDiscussion(panel, reviews) {
  panel.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = `Reviews and Comments for ${panel.dataset.productName}`;
  panel.appendChild(heading);

  if (reviews.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "There are no reviews for this product yet.";
    panel.appendChild(empty);
    return;
  }

  const memberId = Number(localStorage.getItem("memberId"));
  reviews.forEach((review) => {
    const reviewCard = document.createElement("article");
    reviewCard.className = "discussion-review";
    const reviewHeading = document.createElement("h4");
    reviewHeading.textContent = `${review.reviewAuthor} · ${review.rating}/5`;
    const reviewText = document.createElement("p");
    reviewText.textContent = review.reviewText;
    reviewCard.append(reviewHeading, reviewText);

    const commentHeading = document.createElement("h5");
    commentHeading.textContent = `Comments (${review.comments.length})`;
    reviewCard.appendChild(commentHeading);

    const commentTree = buildCommentTree(review, memberId);
    reviewCard.appendChild(commentTree);

    if (memberId !== Number(review.reviewMemberId)) {
      reviewCard.appendChild(makeCommentForm(review.reviewId, null, () => reloadDiscussion(panel, review.productId)));
    }
    panel.appendChild(reviewCard);
  });
}

function buildCommentTree(review, memberId) {
  const list = document.createElement("div");
  list.className = "discussion-comments";
  const childrenByParent = new Map();
  review.comments.forEach((comment) => {
    const key = comment.parentCommentId === null ? "root" : String(comment.parentCommentId);
    if (!childrenByParent.has(key)) childrenByParent.set(key, []);
    childrenByParent.get(key).push(comment);
  });

  const roots = childrenByParent.get("root") || [];
  if (!roots.length) {
    const empty = document.createElement("p");
    empty.className = "discussion-empty";
    empty.textContent = "No comments yet.";
    list.appendChild(empty);
  }
  roots.forEach((comment) => list.appendChild(renderDiscussionComment(review, comment, childrenByParent, memberId)));
  return list;
}

function renderDiscussionComment(review, comment, childrenByParent, memberId) {
  const node = document.createElement("article");
  node.className = "discussion-comment";
  const author = document.createElement("strong");
  author.textContent = comment.memberUsername;
  const text = document.createElement("p");
  text.textContent = comment.commentText;
  node.append(author, text);
  const replies = childrenByParent.get(String(comment.commentId)) || [];
  const reviewAuthorId = Number(review.reviewMemberId);
  const isReviewAuthor = memberId === reviewAuthorId;

  if (!isReviewAuthor || Number(comment.memberId) !== reviewAuthorId) {
    const replyButton = document.createElement("button");
    replyButton.type = "button";
    replyButton.className = "discussion-action";
    replyButton.textContent = "Reply";
    replyButton.addEventListener("click", () => {
      if (!node.querySelector(":scope > .discussion-form")) {
        node.appendChild(makeCommentForm(review.reviewId, comment.commentId, () => reloadDiscussion(document.getElementById(`discussion-${review.productId}`), review.productId)));
      }
    });
    node.appendChild(replyButton);
  }

  if (Number(comment.memberId) === memberId && replies.length === 0) {
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "discussion-action delete-comment-action";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => removeDiscussionComment(comment.commentId, review.productId));
    node.appendChild(deleteButton);
  }
  replies.forEach((reply) => node.appendChild(renderDiscussionComment(review, reply, childrenByParent, memberId)));
  return node;
}

function makeCommentForm(reviewId, parentCommentId, onComplete) {
  const form = document.createElement("form");
  form.className = "discussion-form";
  const input = document.createElement("textarea");
  input.required = true;
  input.maxLength = 2000;
  input.placeholder = parentCommentId === null ? "Write a comment" : "Write a reply";
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "discussion-action";
  submit.textContent = parentCommentId === null ? "Post Comment" : "Post Reply";
  form.append(input, submit);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const response = await fetch("/api/comment/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ reviewId, parentCommentId, commentText: input.value.trim() }),
      });
      const data = await response.json();
      if (response.status === 401 || response.status === 403) {
        localStorage.clear();
        window.location.href = "/auth/login";
        return;
      }
      if (!response.ok || !data.success) throw new Error(data.message || "Could not add the comment.");
      await onComplete();
    } catch (error) {
      submit.disabled = false;
      const message = document.createElement("p");
      message.className = "discussion-error";
      message.textContent = error.message || "Could not add the comment.";
      form.appendChild(message);
    }
  });
  return form;
}

async function reloadDiscussion(panel, productId) {
  const response = await fetch(`/api/review/product/${productId}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Could not refresh comments.");
  renderProductDiscussion(panel, data.reviews);
}

async function removeDiscussionComment(commentId, productId) {
  if (!window.confirm("Delete this comment?")) return;
  try {
    const response = await fetch(`/api/comment/${commentId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Could not delete the comment.");
    await reloadDiscussion(document.getElementById(`discussion-${productId}`), productId);
  } catch (error) {
    showError(error.message || "Could not delete the comment.");
  }
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}

function showError(msg) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = "message error";
}
