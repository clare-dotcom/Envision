// seed.js - clears the database and loads the fictional sample data
// run with: npm run seed
// warning: this deletes every goal and contribution first

const db = require("./db");

db.exec("DELETE FROM contributions; DELETE FROM goals;");
// start the ids from 1 again so the tests always use the same ids
db.exec("DELETE FROM sqlite_sequence WHERE name IN ('goals', 'contributions');");

const addGoal = db.prepare(
  "INSERT INTO goals (name, target_cents, why_note, created_at) VALUES (?, ?, ?, ?)"
);
const addContribution = db.prepare(
  "INSERT INTO contributions (goal_id, amount_cents, created_at) VALUES (?, ?, ?)"
);

// goal 1: the example from my p1 proposal ($2,000 target, $250 + $150)
const trip = addGoal.run(
  "Graduation Trip",
  200000,
  "Celebrating with my family after graduation.",
  "2026-11-01 10:00:00"
).lastInsertRowid;
addContribution.run(trip, 25000, "2026-11-03 09:00:00");
addContribution.run(trip, 15000, "2026-11-17 09:00:00");

// goal 2: amounts with cents, to check the rounding rule
const laptop = addGoal.run(
  "New Laptop",
  150000,
  "A faster laptop for my coding classes.",
  "2026-11-02 10:00:00"
).lastInsertRowid;
addContribution.run(laptop, 33333, "2026-11-05 09:00:00");
addContribution.run(laptop, 10010, "2026-11-19 09:00:00");

// goal 3: no contributions yet, to show the empty history message
addGoal.run("First Car", 500000, null, "2026-11-04 10:00:00");

console.log("Sample data loaded: 3 goals and 4 contributions.");
