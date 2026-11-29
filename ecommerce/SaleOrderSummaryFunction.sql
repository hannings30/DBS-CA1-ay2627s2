CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_category VARCHAR(50) DEFAULT NULL,
    p_sort_by VARCHAR(20) DEFAULT 'order_date',
    p_gender CHARACTER(1) DEFAULT NULL,
    p_status VARCHAR(10) DEFAULT NULL
)
RETURNS TABLE (
    order_id INTEGER,
    order_date TIMESTAMP WITHOUT TIME ZONE,
    customer_name VARCHAR(50),
    gender CHARACTER(1),
    product_name VARCHAR(255),
    category VARCHAR(50),
    quantity NUMERIC,
    unit_price NUMERIC,
    total_amount NUMERIC,
    status VARCHAR(10)
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_start_date IS NOT NULL
       AND p_end_date IS NOT NULL
       AND p_start_date > p_end_date THEN
        RAISE EXCEPTION 'Start date must be on or before end date.';
    END IF;

    IF LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'order_date'))
       NOT IN ('order_date', 'total_amount', 'customer_name', 'status') THEN
        RAISE EXCEPTION 'Sort by must be order_date, total_amount, customer_name, or status.';
    END IF;

    RETURN QUERY
    SELECT so.id,
           so.order_datetime,
           m.username,
           m.gender,
           p.name,
           p.product_type,
           soi.quantity,
           p.unit_price,
           soi.quantity * p.unit_price,
           so.status
    FROM public.sale_order AS so
    LEFT JOIN public.member AS m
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
    ORDER BY
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'order_date')) = 'order_date'
             THEN so.order_datetime END DESC,
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'order_date')) = 'total_amount'
             THEN soi.quantity * p.unit_price END DESC,
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'order_date')) = 'customer_name'
             THEN m.username END ASC,
        CASE WHEN LOWER(COALESCE(NULLIF(BTRIM(p_sort_by), ''), 'order_date')) = 'status'
             THEN so.status END ASC,
        so.id DESC,
        p.name ASC;
END;
$$;
