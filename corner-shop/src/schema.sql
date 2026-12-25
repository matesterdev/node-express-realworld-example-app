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
  created_at   BIGINT NOT NULL -- unix seconds
);

CREATE TABLE products (
  id     SERIAL PRIMARY KEY,
  name   TEXT NOT NULL,
  stock  INTEGER NOT NULL DEFAULT 0
);
