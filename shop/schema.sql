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

ALTER TABLE orders ADD COLUMN coupon_code TEXT;
ALTER TABLE orders ADD COLUMN discount_cents INTEGER NOT NULL DEFAULT 0;

CREATE TABLE coupons (
  code          TEXT PRIMARY KEY,
  percent_off   INTEGER,
  cents_off     INTEGER,
  max_uses      INTEGER NOT NULL,
  used          INTEGER NOT NULL DEFAULT 0,
  expires_at    BIGINT NOT NULL -- unix seconds
);
