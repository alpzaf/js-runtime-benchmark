CREATE TABLE IF NOT EXISTS items (
  id    SERIAL PRIMARY KEY,
  name  VARCHAR(100) NOT NULL,
  value INTEGER NOT NULL,
  label VARCHAR(50) NOT NULL
);

CREATE INDEX idx_items_name ON items(name);
