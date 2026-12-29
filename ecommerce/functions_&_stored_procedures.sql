-- Consolidated definitions for review, comment, and sales summary functions.

-- Create a review only when this member has a completed order containing
-- the selected product. The application must pass the authenticated
-- member ID from req.user, not a member ID supplied by the browser form.
CREATE OR REPLACE FUNCTION public.create_review(
    p_member_id INTEGER,
    p_product_id INTEGER,
    p_rating SMALLINT,
    p_review_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_id INTEGER;
    v_completed_order_count INTEGER;
BEGIN
    IF p_member_id IS NULL THEN
        RAISE EXCEPTION 'Member is required.';
    END IF;

    IF p_product_id IS NULL THEN
        RAISE EXCEPTION 'Product is required.';
    END IF;

    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    IF p_review_text IS NULL OR BTRIM(p_review_text) = '' THEN
        RAISE EXCEPTION 'Review text cannot be empty.';
    END IF;

    SELECT COUNT(*) INTO v_completed_order_count
    FROM public.sale_order AS so
    JOIN public.sale_order_item AS soi
        ON soi.sale_order_id = so.id
    WHERE so.member_id = p_member_id
      AND so.status = 'COMPLETED'
      AND soi.product_id = p_product_id;

    IF v_completed_order_count = 0 THEN
        RAISE EXCEPTION 'A completed order for this product is required before reviewing it.';
    END IF;

    INSERT INTO public.review (member_id, product_id, rating, review_text)
    VALUES (p_member_id, p_product_id, p_rating, BTRIM(p_review_text))
    RETURNING id INTO v_review_id;

    RETURN v_review_id;
END;
$$;

-- Retrieve a member's reviews with the product name for display.
CREATE OR REPLACE FUNCTION public.get_reviews(
    p_member_id INTEGER
)
RETURNS TABLE (
    review_id INTEGER,
    product_id INTEGER,
    product_name VARCHAR(255),
    rating SMALLINT,
    review_text TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE,
    updated_at TIMESTAMP WITHOUT TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_member_id IS NULL THEN
        RAISE EXCEPTION 'Member is required.';
    END IF;

    RETURN QUERY
    SELECT r.id,
           r.product_id,
           p.name,
           r.rating,
           r.review_text,
           r.created_at,
           r.updated_at
    FROM public.review AS r
    JOIN public.product AS p
        ON p.id = r.product_id
    WHERE r.member_id = p_member_id
    ORDER BY r.created_at DESC, r.id DESC;
END;
$$;

-- Update a review only when it belongs to the member making the request.
CREATE OR REPLACE FUNCTION public.update_review(
    p_review_id INTEGER,
    p_member_id INTEGER,
    p_rating SMALLINT,
    p_review_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_count INTEGER;
BEGIN
    IF p_review_id IS NULL THEN
        RAISE EXCEPTION 'Review is required.';
    END IF;

    IF p_member_id IS NULL THEN
        RAISE EXCEPTION 'Member is required.';
    END IF;

    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    IF p_review_text IS NULL OR BTRIM(p_review_text) = '' THEN
        RAISE EXCEPTION 'Review text cannot be empty.';
    END IF;

    SELECT COUNT(*) INTO v_review_count
    FROM public.review
    WHERE id = p_review_id
      AND member_id = p_member_id;

    IF v_review_count = 0 THEN
        RAISE EXCEPTION 'Review not found or you do not have permission to update it.';
    END IF;

    UPDATE public.review
    SET rating = p_rating,
        review_text = BTRIM(p_review_text),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_review_id
      AND member_id = p_member_id;

    RETURN p_review_id;
END;
$$;

-- Delete a review only when it belongs to the member making the request.
CREATE OR REPLACE FUNCTION public.delete_review(
    p_review_id INTEGER,
    p_member_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_count INTEGER;
BEGIN
    IF p_review_id IS NULL THEN
        RAISE EXCEPTION 'Review is required.';
    END IF;

    IF p_member_id IS NULL THEN
        RAISE EXCEPTION 'Member is required.';
    END IF;

    SELECT COUNT(*) INTO v_review_count
    FROM public.review
    WHERE id = p_review_id
      AND member_id = p_member_id;

    IF v_review_count = 0 THEN
        RAISE EXCEPTION 'Review not found or you do not have permission to delete it.';
    END IF;

    DELETE FROM public.review
    WHERE id = p_review_id
      AND member_id = p_member_id;

    RETURN p_review_id;
END;
$$;

-- Create a top-level comment or a reply on a review.
CREATE OR REPLACE FUNCTION public.create_comment(
    p_review_id INTEGER,
    p_member_id INTEGER,
    p_parent_comment_id INTEGER,
    p_comment_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_count INTEGER;
    v_review_author_id INTEGER;
    v_parent_count INTEGER;
    v_parent_author_count INTEGER;
    v_comment_id INTEGER;
BEGIN
    IF p_review_id IS NULL THEN
        RAISE EXCEPTION 'Review is required.';
    END IF;

    IF p_member_id IS NULL THEN
        RAISE EXCEPTION 'Member is required.';
    END IF;

    IF p_comment_text IS NULL OR BTRIM(p_comment_text) = '' THEN
        RAISE EXCEPTION 'Comment text cannot be empty.';
    END IF;

    SELECT COUNT(*) INTO v_review_count
    FROM public.review
    WHERE id = p_review_id;

    IF v_review_count = 0 THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    SELECT member_id INTO v_review_author_id
    FROM public.review
    WHERE id = p_review_id;

    IF p_parent_comment_id IS NULL THEN
        IF p_member_id = v_review_author_id THEN
            RAISE EXCEPTION 'The review author cannot add a top-level comment to their own review.';
        END IF;
    ELSE
        SELECT COUNT(*) INTO v_parent_count
        FROM public.comment
        WHERE id = p_parent_comment_id
          AND review_id = p_review_id;

        IF v_parent_count = 0 THEN
            RAISE EXCEPTION 'Parent comment must belong to this review.';
        END IF;

        IF p_member_id = v_review_author_id THEN
            SELECT COUNT(*) INTO v_parent_author_count
            FROM public.comment
            WHERE id = p_parent_comment_id
              AND review_id = p_review_id
              AND member_id <> v_review_author_id;

            IF v_parent_author_count = 0 THEN
                RAISE EXCEPTION 'The review author can reply only to another member''s comment.';
            END IF;
        END IF;
    END IF;

    INSERT INTO public.comment (
        review_id,
        member_id,
        parent_comment_id,
        comment_text
    )
    VALUES (
        p_review_id,
        p_member_id,
        p_parent_comment_id,
        BTRIM(p_comment_text)
    )
    RETURNING id INTO v_comment_id;

    RETURN v_comment_id;
END;
$$;

-- Retrieve a review's comments in creation order, including reply links.
CREATE OR REPLACE FUNCTION public.get_comments(
    p_review_id INTEGER
)
RETURNS TABLE (
    comment_id INTEGER,
    review_id INTEGER,
    member_id INTEGER,
    member_username VARCHAR(50),
    parent_comment_id INTEGER,
    comment_text TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_count INTEGER;
BEGIN
    IF p_review_id IS NULL THEN
        RAISE EXCEPTION 'Review is required.';
    END IF;

    SELECT COUNT(*) INTO v_review_count
    FROM public.review
    WHERE id = p_review_id;

    IF v_review_count = 0 THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    RETURN QUERY
    SELECT c.id,
           c.review_id,
           c.member_id,
           m.username,
           c.parent_comment_id,
           c.comment_text,
           c.created_at
    FROM public.comment AS c
    JOIN public.member AS m
        ON m.id = c.member_id
    WHERE c.review_id = p_review_id
    ORDER BY c.created_at, c.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_comment(
    p_comment_id INTEGER,
    p_member_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_comment_count INTEGER;
    v_reply_count INTEGER;
BEGIN
    IF p_comment_id IS NULL OR p_member_id IS NULL THEN
        RAISE EXCEPTION 'Comment and member are required.';
    END IF;

    SELECT COUNT(*) INTO v_comment_count
    FROM public.comment
    WHERE id = p_comment_id
      AND member_id = p_member_id;

    IF v_comment_count = 0 THEN
        RAISE EXCEPTION 'Comment not found or does not belong to this member.';
    END IF;

    SELECT COUNT(*) INTO v_reply_count
    FROM public.comment
    WHERE parent_comment_id = p_comment_id;

    IF v_reply_count > 0 THEN
        RAISE EXCEPTION 'Delete the replies before deleting this comment.';
    END IF;

    DELETE FROM public.comment
    WHERE id = p_comment_id
      AND member_id = p_member_id;

    RETURN p_comment_id;
END;
$$;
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
