-- Defines the admin sales order summary function.
DROP FUNCTION IF EXISTS public.get_sale_order_summary(
    DATE,
    DATE,
    VARCHAR,
    VARCHAR,
    CHARACTER,
    VARCHAR
);

CREATE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_category VARCHAR(50) DEFAULT NULL,
    p_sort_by VARCHAR(20) DEFAULT 'total_revenue',
    p_gender CHARACTER(1) DEFAULT NULL,
    p_status VARCHAR(10) DEFAULT NULL
)
RETURNS TABLE (
    product_id INTEGER,
    product_name VARCHAR(255),
    category VARCHAR(50),
    order_count BIGINT,
    units_sold NUMERIC,
    product_revenue NUMERIC,
    total_orders BIGINT,
    total_revenue NUMERIC,
    total_customers BIGINT,
    average_order_value NUMERIC
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_start_date IS NOT NULL
       AND p_end_date IS NOT NULL
       AND p_start_date > p_end_date THEN
        RAISE EXCEPTION 'Start date must be on or before end date.';
    END IF;

    IF LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'total_revenue'))
       NOT IN ('total_revenue', 'units_sold', 'order_count', 'product_name') THEN
        RAISE EXCEPTION 'Sort by must be total_revenue, units_sold, order_count, or product_name.';
    END IF;

    RETURN QUERY
    WITH filtered_sales AS (
        SELECT so.id AS order_id,
               so.member_id,
               p.id AS product_id,
               p.name AS product_name,
               p.product_type AS category,
               soi.quantity,
               soi.quantity * p.unit_price AS line_revenue
        FROM public.sale_order AS so
        JOIN public.member AS m
            ON m.id = so.member_id
        JOIN public.sale_order_item AS soi
            ON soi.sale_order_id = so.id
        JOIN public.product AS p
            ON p.id = soi.product_id
        WHERE (p_start_date IS NULL OR so.order_datetime::DATE >= p_start_date)
          AND (p_end_date IS NULL OR so.order_datetime::DATE <= p_end_date)
          AND (NULLIF(BTRIM(p_product_category), '') IS NULL
               OR p.product_type = BTRIM(p_product_category))
          AND (p_gender IS NULL OR UPPER(m.gender) = UPPER(p_gender))
          AND (NULLIF(BTRIM(p_status), '') IS NULL
               OR UPPER(so.status) = UPPER(BTRIM(p_status)))
    ),
    product_totals AS (
        SELECT fs.product_id,
               fs.product_name,
               fs.category,
               COUNT(DISTINCT fs.order_id) AS order_count,
               SUM(fs.quantity) AS units_sold,
               SUM(fs.line_revenue) AS product_revenue
        FROM filtered_sales AS fs
        GROUP BY fs.product_id, fs.product_name, fs.category
    ),
    overall_totals AS (
        SELECT COUNT(DISTINCT fs.order_id) AS total_orders,
               COALESCE(SUM(fs.line_revenue), 0) AS total_revenue,
               COUNT(DISTINCT fs.member_id) AS total_customers,
               COALESCE(
                   SUM(fs.line_revenue) / NULLIF(COUNT(DISTINCT fs.order_id), 0),
                   0
               ) AS average_order_value
        FROM filtered_sales AS fs
    )
    SELECT pt.product_id,
           pt.product_name,
           pt.category,
           pt.order_count,
           pt.units_sold,
           pt.product_revenue,
           ot.total_orders,
           ot.total_revenue,
           ot.total_customers,
           ot.average_order_value
    FROM product_totals AS pt
    CROSS JOIN overall_totals AS ot
    ORDER BY
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'total_revenue')) = 'total_revenue'
             THEN pt.product_revenue END DESC,
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'total_revenue')) = 'units_sold'
             THEN pt.units_sold END DESC,
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'total_revenue')) = 'order_count'
             THEN pt.order_count END DESC,
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'total_revenue')) = 'product_name'
             THEN pt.product_name END ASC,
        pt.product_name ASC;
END;
$$;
