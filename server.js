// server.js - the express api for envision
// the browser talks to these routes, and the routes talk to sqlite

const express = require("express");
const path = require("path");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

// limits for this project
const MAX_CENTS = 100000000; // $1,000,000.00
const MAX_NAME_LENGTH = 60;
const MAX_NOTE_LENGTH = 200;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ---------- helper functions ----------

// turns text like "12.5" into 1250 cents without using decimals
// returns null if the text is not a valid amount
function toCents(value) {
  const text = String(value ?? "").trim();

  // only digits, with an optional dot and 1 or 2 digits after it
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const parts = text.split(".");
  const dollars = Number(parts[0]);
  const cents = Number((parts[1] || "").padEnd(2, "0"));
  return dollars * 100 + cents;
}

// checks an amount and returns an error message, or "" if it is fine
function checkAmount(value, label) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return label + " is required.";
  }
  const cents = toCents(value);
  if (cents === null) {
    return label + " must be a positive number with at most two decimal places.";
  }
  if (cents <= 0) {
    return label + " must be greater than $0.00.";
  }
  if (cents > MAX_CENTS) {
    return label + " cannot be more than $1,000,000.00.";
  }
  return "";
}

// adds the financial results to a goal row
// total saved comes from the stored contributions
function addProgress(goal) {
  const saved = goal.saved_cents;
  const target = goal.target_cents;

  goal.remaining_cents = Math.max(0, target - saved);
  // rounding rule: the percent is rounded down to a whole number,
  // so a goal never shows 100% before it is really reached
  goal.percent = Math.floor((saved * 100) / target);
  goal.reached = saved >= target;
  return goal;
}

// finds one goal (with its total saved), or undefined if it does not exist
function findGoal(id) {
  return db
    .prepare(
      `SELECT g.id, g.name, g.target_cents, g.why_note, g.created_at,
              COALESCE(SUM(c.amount_cents), 0) AS saved_cents
       FROM goals g
       LEFT JOIN contributions c ON c.goal_id = g.id
       WHERE g.id = ?
       GROUP BY g.id`
    )
    .get(id);
}

// turns the :id in the url into a positive whole number, or null
function readId(text) {
  const id = Number(text);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// ---------- routes ----------

// get all goals with their progress
app.get("/api/goals", (req, res) => {
  const rows = db
    .prepare(
      `SELECT g.id, g.name, g.target_cents, g.why_note, g.created_at,
              COALESCE(SUM(c.amount_cents), 0) AS saved_cents
       FROM goals g
       LEFT JOIN contributions c ON c.goal_id = g.id
       GROUP BY g.id
       ORDER BY g.id`
    )
    .all();

  res.json(rows.map(addProgress));
});

// create a new goal
app.post("/api/goals", (req, res) => {
  const name = String(req.body.name ?? "").trim();
  const whyNote = String(req.body.whyNote ?? "").trim();

  if (name === "") {
    return res.status(400).json({ error: "Goal name is required." });
  }
  if (name.length > MAX_NAME_LENGTH) {
    return res.status(400).json({ error: "Goal name can be at most 60 characters." });
  }
  const amountError = checkAmount(req.body.target, "Target amount");
  if (amountError) {
    return res.status(400).json({ error: amountError });
  }
  if (whyNote.length > MAX_NOTE_LENGTH) {
    return res.status(400).json({ error: "Your reason can be at most 200 characters." });
  }

  const result = db
    .prepare("INSERT INTO goals (name, target_cents, why_note) VALUES (?, ?, ?)")
    .run(name, toCents(req.body.target), whyNote === "" ? null : whyNote);

  // send back the new goal so the page can show it right away
  res.status(201).json(addProgress(findGoal(result.lastInsertRowid)));
});

// get one goal with its progress
app.get("/api/goals/:id", (req, res) => {
  const id = readId(req.params.id);
  const goal = id ? findGoal(id) : undefined;

  if (!goal) {
    return res.status(404).json({ error: "Goal not found." });
  }
  res.json(addProgress(goal));
});

// get the contribution history for one goal (newest first)
app.get("/api/goals/:id/contributions", (req, res) => {
  const id = readId(req.params.id);
  if (!id || !findGoal(id)) {
    return res.status(404).json({ error: "Goal not found." });
  }

  const rows = db
    .prepare(
      `SELECT id, goal_id, amount_cents, created_at
       FROM contributions
       WHERE goal_id = ?
       ORDER BY created_at DESC, id DESC`
    )
    .all(id);

  res.json(rows);
});

// record a contribution toward a goal
app.post("/api/goals/:id/contributions", (req, res) => {
  const id = readId(req.params.id);
  if (!id || !findGoal(id)) {
    return res.status(404).json({ error: "Goal not found." });
  }

  const amountError = checkAmount(req.body.amount, "Contribution amount");
  if (amountError) {
    return res.status(400).json({ error: amountError });
  }

  db.prepare("INSERT INTO contributions (goal_id, amount_cents) VALUES (?, ?)").run(
    id,
    toCents(req.body.amount)
  );

  // return the updated goal, recalculated from the stored contributions
  res.status(201).json(addProgress(findGoal(id)));
});

// totals across every goal, for the dashboard summary
app.get("/api/summary", (req, res) => {
  const goals = db
    .prepare(
      `SELECT g.id, g.target_cents, COALESCE(SUM(c.amount_cents), 0) AS saved_cents
       FROM goals g
       LEFT JOIN contributions c ON c.goal_id = g.id
       GROUP BY g.id`
    )
    .all()
    .map(addProgress);

  let totalSaved = 0;
  let totalTarget = 0;
  let reachedCount = 0;

  for (const goal of goals) {
    totalSaved = totalSaved + goal.saved_cents;
    totalTarget = totalTarget + goal.target_cents;
    if (goal.reached) {
      reachedCount = reachedCount + 1;
    }
  }

  res.json({
    goal_count: goals.length,
    reached_count: reachedCount,
    total_saved_cents: totalSaved,
    total_target_cents: totalTarget,
  });
});

// any other /api address does not exist
app.use("/api", (req, res) => {
  res.status(404).json({ error: "That API route does not exist." });
});

// catches broken json and unexpected errors so the server keeps running
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The request body is not valid JSON." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log("Envision is running at http://localhost:" + PORT);
});
