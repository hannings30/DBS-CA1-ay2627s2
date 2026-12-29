const adminModel = require("../models/adminModel");

const getSalesOrderSummary = async (req, res) => {
  const { startDate, endDate, productCategory, sortBy, gender, status } = req.query;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const allowedSorts = ["total_revenue", "units_sold", "order_count", "product_name"];
  const allowedGenders = ["M", "F"];
  const allowedStatuses = ["COMPLETED", "PACKING", "CANCELLED"];

  if ((startDate && !datePattern.test(startDate)) || (endDate && !datePattern.test(endDate))) {
    return res.status(400).json({ success: false, message: "Dates must use the YYYY-MM-DD format." });
  }

  if (startDate && endDate && startDate > endDate) {
    return res.status(400).json({ success: false, message: "Start date must be on or before end date." });
  }

  if (sortBy && !allowedSorts.includes(sortBy)) {
    return res.status(400).json({ success: false, message: "Select a valid sort option." });
  }

  if (gender && !allowedGenders.includes(gender)) {
    return res.status(400).json({ success: false, message: "Select a valid gender filter." });
  }

  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: "Select a valid order status." });
  }

  try {
    const rows = await adminModel.getSalesOrderSummary({
      startDate: startDate || null,
      endDate: endDate || null,
      productCategory: productCategory || null,
      sortBy: sortBy || "total_revenue",
      gender: gender || null,
      status: status || null,
    });

    return res.json({ success: true, rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Could not load the sales order summary." });
  }
};

module.exports = { getSalesOrderSummary };
