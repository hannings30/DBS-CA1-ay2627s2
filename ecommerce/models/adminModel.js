const { query } = require("../config/database");

const getSalesOrderSummary = async (filters) => {
  const result = await query(
    `SELECT *
     FROM public.get_sale_order_summary(
       $1::DATE,
       $2::DATE,
       $3::VARCHAR,
       $4::VARCHAR,
       $5::CHARACTER(1),
       $6::VARCHAR
     )`,
    [
      filters.startDate,
      filters.endDate,
      filters.productCategory,
      filters.sortBy,
      filters.gender,
      filters.status,
    ]
  );

  return result.rows;
};

module.exports = { getSalesOrderSummary };
