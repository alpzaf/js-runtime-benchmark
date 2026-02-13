INSERT INTO items (name, value, label)
SELECT
  'item-' || gs,
  gs * 7 % 1000,
  'label-' || (gs % 50)
FROM generate_series(1, 5000) AS gs;
