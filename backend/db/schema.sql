CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
  productName TEXT NOT NULL CHECK(length(trim(productName)) BETWEEN 1 AND 120),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  dueDate TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','In Progress','Completed'))
) STRICT;
CREATE INDEX IF NOT EXISTS orders_status_due ON orders(status, dueDate);

CREATE TABLE IF NOT EXISTS operator_password (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  salt BLOB NOT NULL,
  hash BLOB NOT NULL
) STRICT;
