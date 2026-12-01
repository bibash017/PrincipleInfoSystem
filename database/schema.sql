-- FoodBridge database (SQLite)
-- server.js runs this file every time it starts.
-- "IF NOT EXISTS" means each table is only created the first time.

-- One row for every account
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,   -- 1, 2, 3 ... given automatically
  role          TEXT NOT NULL,                       -- donor, recipient or volunteer
  full_name     TEXT NOT NULL,
  org_name      TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,                -- two accounts can't share an email
  password_hash TEXT NOT NULL,                       -- scrambled password, never the real one
  created_at    TEXT DEFAULT CURRENT_TIMESTAMP
);

-- One row for every food donation
CREATE TABLE IF NOT EXISTS donations (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  donor_id       INTEGER NOT NULL,                   
  food_item      TEXT NOT NULL,
  quantity       TEXT NOT NULL,
  pickup_by      TEXT NOT NULL,                      
  pickup_address TEXT NOT NULL,
  status         TEXT DEFAULT 'Available',
  created_at     TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (donor_id) REFERENCES users(id)        
);
