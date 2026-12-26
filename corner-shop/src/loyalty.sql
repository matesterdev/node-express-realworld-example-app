CREATE TABLE loyalty_accounts (
  customer_id  INTEGER PRIMARY KEY REFERENCES customers (id),
  points       INTEGER NOT NULL DEFAULT 0
);
