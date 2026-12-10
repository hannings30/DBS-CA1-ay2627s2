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
    document.getElementById("resultCount").textContent = `${data.rows.length} order items`;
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
        <td colspan="10" class="table-placeholder">
          <div class="placeholder-content"><p>No matching orders found.</p></div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = rows.map((row) => `
    <tr>
      <td>${escapeHtml(row.orderId)}</td>
      <td>${escapeHtml(new Date(row.orderDate).toLocaleString("en-SG"))}</td>
      <td>${escapeHtml(row.customerName || "Guest")}</td>
      <td>${escapeHtml(row.gender || "-")}</td>
      <td>${escapeHtml(row.productName)}</td>
      <td>${escapeHtml(row.category)}</td>
      <td>${escapeHtml(row.quantity)}</td>
      <td>${formatCurrency(row.unitPrice)}</td>
      <td>${formatCurrency(row.totalAmount)}</td>
      <td>${escapeHtml(row.status || "-")}</td>
    </tr>`).join("");
}

function updateStatCards(rows) {
  const orderTotals = new Map();
  const customers = new Set();
  let totalRevenue = 0;

  rows.forEach((row) => {
    const lineTotal = Number(row.totalAmount) || 0;
    totalRevenue += lineTotal;
    orderTotals.set(row.orderId, (orderTotals.get(row.orderId) || 0) + lineTotal);
    if (row.customerName) customers.add(row.customerName);
  });

  const totalOrders = orderTotals.size;
  const averageOrder = totalOrders === 0 ? 0 : totalRevenue / totalOrders;

  document.getElementById("statTotalOrders").textContent = totalOrders;
  document.getElementById("statTotalRevenue").textContent = formatCurrency(totalRevenue);
  document.getElementById("statTotalCustomers").textContent = customers.size;
  document.getElementById("statAvgOrder").textContent = formatCurrency(averageOrder);
}

function clearTable() {
  document.getElementById("resultCount").textContent = "No data loaded";
  document.getElementById("summaryTableBody").innerHTML = `
    <tr>
      <td colspan="10" class="table-placeholder">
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
  document.getElementById("sortBy").value = "order_date";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";
  loadSummary();
}

function exportCSV() {
  const rows = Array.from(document.querySelectorAll("#summaryTableBody tr"));
  const dataRows = rows.filter((row) => row.cells.length === 10);

  if (dataRows.length === 0) return;

  const csv = [
    ["Order ID", "Order Date", "Customer Name", "Gender", "Product Name", "Category", "Quantity", "Unit Price", "Total Amount", "Status"],
    ...dataRows.map((row) => Array.from(row.cells, (cell) => cell.textContent.trim())),
  ].map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");

  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = "sales-order-summary.csv";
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
