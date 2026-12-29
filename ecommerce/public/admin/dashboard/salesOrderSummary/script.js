document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token || Number(role) !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "Admin";
  loadSummary();
});

async function loadSummary() {
  const message = document.getElementById("message");
  const filters = new URLSearchParams({
    startDate: document.getElementById("startDate").value,
    endDate: document.getElementById("endDate").value,
    productCategory: document.getElementById("productCategory").value,
    sortBy: document.getElementById("sortBy").value,
    gender: document.getElementById("genderFilter").value,
    status: document.getElementById("statusFilter").value,
  });

  message.className = "message hidden";

  try {
    const response = await fetch(`/api/admin/sales-order-summary?${filters}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await response.json();

    if (!response.ok || !data.success) {
      if (response.status === 401 || response.status === 403) {
        localStorage.clear();
        window.location.href = "/auth/login";
        return;
      }
      throw new Error(data.message || "Could not load the sales order summary.");
    }

    renderTable(data.rows);
    updateStatCards(data.rows);
    document.getElementById("resultCount").textContent = `${data.rows.length} products summarized`;
  } catch (err) {
    clearTable();
    showMessage(message, err.message, "error");
  }
}

function renderTable(rows) {
  const tbody = document.getElementById("summaryTableBody");

  if (rows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="table-placeholder">
          <div class="placeholder-content"><p>No matching orders found.</p></div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = rows.map((row) => `
    <tr>
      <td>${escapeHtml(row.productId)}</td>
      <td>${escapeHtml(row.productName)}</td>
      <td>${escapeHtml(row.category)}</td>
      <td>${escapeHtml(row.orderCount)}</td>
      <td>${escapeHtml(row.unitsSold)}</td>
      <td>${formatCurrency(row.productRevenue)}</td>
    </tr>`).join("");
}

function updateStatCards(rows) {
  const summary = rows[0] || {};

  document.getElementById("statTotalOrders").textContent = Number(summary.totalOrders) || 0;
  document.getElementById("statTotalRevenue").textContent = formatCurrency(summary.totalRevenue);
  document.getElementById("statTotalCustomers").textContent = Number(summary.totalCustomers) || 0;
  document.getElementById("statAvgOrder").textContent = formatCurrency(summary.averageOrderValue);
}

function clearTable() {
  document.getElementById("resultCount").textContent = "No data loaded";
  document.getElementById("summaryTableBody").innerHTML = `
    <tr>
      <td colspan="6" class="table-placeholder">
        <div class="placeholder-content"><p>Unable to load order data.</p></div>
      </td>
    </tr>`;

  ["statTotalOrders", "statTotalRevenue", "statTotalCustomers", "statAvgOrder"]
    .forEach((id) => {
      document.getElementById(id).textContent = "-";
    });
}

function resetFilters() {
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = "";
  document.getElementById("productCategory").value = "";
  document.getElementById("sortBy").value = "total_revenue";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";
  loadSummary();
}

function exportCSV() {
  const rows = Array.from(document.querySelectorAll("#summaryTableBody tr"));
  const dataRows = rows.filter((row) => row.cells.length === 6);

  if (dataRows.length === 0) return;

  const csv = [
    ["Product ID", "Product Name", "Category", "Orders", "Units Sold", "Product Revenue"],
    ...dataRows.map((row) => Array.from(row.cells, (cell) => cell.textContent.trim())),
  ].map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");

  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = "sales-by-product-summary.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-SG", { style: "currency", currency: "SGD" }).format(Number(value) || 0);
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

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
