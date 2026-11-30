-- envision database schema
-- money is stored as whole numbers of cents (e.g. $12.50 is stored as 1250)

-- one row per savings goal
CREATE TABLE IF NOT EXISTS goals (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  name         TEXT    NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
  target_cents INTEGER NOT NULL CHECK (target_cents > 0 AND target_cents <= 100000000),
  why_note     TEXT    CHECK (why_note IS NULL OR length(why_note) <= 200),
  created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- one row per contribution; every contribution belongs to one goal
CREATE TABLE IF NOT EXISTS contributions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id      INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0 AND amount_cents <= 100000000),
  created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
