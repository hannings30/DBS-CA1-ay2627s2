# DBS CA1 - HydroMax Shop

This project adds product reviews, comments, and an admin sales order summary to the HydroMax Shop starter application.

## Setup

1. Restore the starter `ecommerce` database using the CA1 setup instructions.
2. Open pgAdmin and connect to the restored `ecommerce` database.
3. Run `ecommerce/CreateReviewCommentTables.sql` to create the review and comment tables.
4. Run `ecommerce/functions_&_stored_procedures.sql` to create the review, comment, and sales summary functions. The individual source files are also available if you want to run them separately.
5. Create an `ecommerce/.env` file with the database and server settings:

   ```text
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_database_password
   DB_NAME=ecommerce
   JWT_SECRET=your_secret_value
   JWT_EXPIRES_IN=24h
   ```

6. In a terminal, run the app:

   ```text
   cd ecommerce
   npm install
   npm run dev
   ```

7. Open `http://localhost:3000` in a browser and log in.

## Features

### Reviews

- Members can create a review for a product they have ordered in a completed order.
- Members can view, update, and delete their own reviews from **My Reviews**.
- Deleting a review also deletes its comments.

### Comments

- Members can open a product card's discussion to add comments to reviews and reply to comments.
- A review author cannot add a top-level comment to their own review. They can reply to another member's comment.
- Members can delete their own comments. A comment with replies must have those replies deleted first.

### Admin sales order summary

- Admin members can view product sales totals and filter by dates, product category, gender, and status.
- The database function groups results by product and calculates product revenue, units sold, order counts, and overall summary cards.
- The dashboard can sort the summary and export it to CSV.

## Database functions

`functions_&_stored_procedures.sql` is the consolidated export for the assignment submission. It defines:

- `create_review`, `get_reviews`, `update_review`, and `delete_review`
- `create_comment`, `get_comments`, and `delete_comment`
- `get_sale_order_summary`

`ReviewCommentFunctions.sql` and `SaleOrderSummaryFunction.sql` are the individual source files for these functions.

## Demo checklist

1. Log in as a member with a completed order and create a review for one of its products.
2. Open **My Reviews**, edit the review, and delete a review created for testing.
3. Log in as a different member and open a product card's **Read Reviews and Comments** section.
4. Add a top-level comment, then log in as the review author and reply to it.
5. Delete a comment that you wrote. Delete replies before deleting their parent comment.
6. Log in as an admin and open the Sales Order Summary page. Show the filters, summary cards, and CSV export.
7. In pgAdmin, show the review and comment tables, the functions, and the results of the order summary function.

## Main folders

- `ecommerce/controllers` handles API requests.
- `ecommerce/models` runs database queries and functions.
- `ecommerce/routes` defines the API endpoints.
- `ecommerce/public` contains the browser pages, styles, and scripts.
- `ecommerce/*.sql` contains the database setup and function scripts.
