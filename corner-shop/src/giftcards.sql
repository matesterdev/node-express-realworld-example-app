CREATE TABLE gift_cards (
  id             SERIAL PRIMARY KEY,
  customer_id    INTEGER NOT NULL REFERENCES customers (id),
  code           TEXT NOT NULL UNIQUE,
  balance_cents  INTEGER NOT NULL,
  expires_at     BIGINT NOT NULL -- unix seconds
);
