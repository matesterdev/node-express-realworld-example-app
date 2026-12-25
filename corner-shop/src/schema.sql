CREATE TABLE customers (
  id         SERIAL PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  is_staff   BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE orders (
  id           SERIAL PRIMARY KEY,
  customer_id  INTEGER NOT NULL REFERENCES customers (id),
  total_cents  INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'paid',
  payment_id   TEXT NOT NULL,
  note         TEXT,
  created_at   BIGINT NOT NULL -- unix seconds
);

CREATE TABLE coupons (
  code         TEXT PRIMARY KEY,
  percent_off  INTEGER NOT NULL CHECK (percent_off BETWEEN 1 AND 100),
  max_uses     INTEGER NOT NULL,
  used         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id     SERIAL PRIMARY KEY,
  name   TEXT NOT NULL,
  stock  INTEGER NOT NULL DEFAULT 0
);
