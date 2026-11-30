// app.js - runs in the browser
// it sends requests to the express api and shows the results on the page

// ---------- connect to the page ----------
const totalSavedOutput = document.getElementById("total-saved");
const totalTargetOutput = document.getElementById("total-target");
const goalCountOutput = document.getElementById("goal-count");
const reachedCountOutput = document.getElementById("reached-count");
const summaryMessage = document.getElementById("summary-message");

const goalForm = document.getElementById("goal-form");
const goalNameInput = document.getElementById("goal-name");
const goalTargetInput = document.getElementById("goal-target");
const goalWhyInput = document.getElementById("goal-why");
const goalButton = document.getElementById("goal-button");
const goalMessage = document.getElementById("goal-message");

const goalsStatus = document.getElementById("goals-status");
const goalList = document.getElementById("goal-list");

const detailsSection = document.getElementById("details");
const detailsHeading = document.getElementById("details-heading");
const detailsWhy = document.getElementById("details-why");
const detailsSaved = document.getElementById("details-saved");
const detailsRemaining = document.getElementById("details-remaining");
const detailsTarget = document.getElementById("details-target");
const detailsPercent = document.getElementById("details-percent");
const detailsBar = document.getElementById("details-bar");
const detailsMotivation = document.getElementById("details-motivation");

const contributionForm = document.getElementById("contribution-form");
const amountInput = document.getElementById("contribution-amount");
const contributionButton = document.getElementById("contribution-button");
const contributionMessage = document.getElementById("contribution-message");
const historyStatus = document.getElementById("history-status");
const historyList = document.getElementById("history-list");

// the goal that is open in the details panel
let selectedGoalId = null;

// ---------- small helpers ----------

// the server sends cents; we only divide by 100 to display the amount
function formatMoney(cents) {
  return "$" + (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// shows a green or red message
function showMessage(element, text, type) {
  element.textContent = text;
  element.className = "message " + type;
}

// a few encouraging words based on progress
function motivation(goal) {
  if (goal.reached) {
    return "Goal reached! You did it.";
  }
  if (goal.percent === 0) {
    return "Every goal starts with a first step.";
  }
  if (goal.percent < 50) {
    return "Great start - keep going!";
  }
  return "More than halfway there!";
}

// sends a request and returns the json, or throws the server's error message
async function requestJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong.");
  }
  return data;
}

// ---------- summary ----------

async function loadSummary() {
  try {
    const summary = await requestJson("/api/summary");
    totalSavedOutput.textContent = formatMoney(summary.total_saved_cents);
    totalTargetOutput.textContent = formatMoney(summary.total_target_cents);
    goalCountOutput.textContent = summary.goal_count;
    reachedCountOutput.textContent = summary.reached_count;
    summaryMessage.textContent = "";
  } catch (error) {
    showMessage(summaryMessage, "Could not load the summary. Is the server running?", "error");
  }
}

// ---------- goal list ----------

async function loadGoals() {
  goalsStatus.textContent = "Loading goals...";

  try {
    const goals = await requestJson("/api/goals");

    // clear the old cards before building the new ones
    goalList.textContent = "";

    if (goals.length === 0) {
      goalsStatus.textContent = "No goals yet. Create your first goal above.";
      return;
    }
    goalsStatus.textContent = "";

    for (const goal of goals) {
      goalList.appendChild(makeGoalCard(goal));
    }
  } catch (error) {
    goalsStatus.textContent = "Could not load goals. Is the server running?";
  }
}

// builds one card for the goal list
function makeGoalCard(goal) {
  const item = document.createElement("li");
  item.className = "goal-card";
  if (goal.id === selectedGoalId) {
    item.className = "goal-card selected";
  }

  const title = document.createElement("h3");
  title.textContent = goal.name;
  item.appendChild(title);

  if (goal.reached) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Goal reached";
    item.appendChild(badge);
  }

  const savedText = document.createElement("p");
  savedText.textContent = formatMoney(goal.saved_cents) + " of " + formatMoney(goal.target_cents);
  item.appendChild(savedText);

  // progress bar (the bar stops at 100% even if the goal is passed)
  const bar = document.createElement("div");
  bar.className = "progress";
  const fill = document.createElement("div");
  fill.className = "progress-fill";
  fill.style.width = Math.min(goal.percent, 100) + "%";
  bar.appendChild(fill);
  item.appendChild(bar);

  const percentText = document.createElement("p");
  percentText.textContent =
    goal.percent + "% saved - " + formatMoney(goal.remaining_cents) + " to go";
  item.appendChild(percentText);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "button light";
  button.textContent = "View details";
  button.addEventListener("click", () => openGoal(goal.id));
  item.appendChild(button);

  return item;
}

// ---------- create a goal ----------

goalForm.addEventListener("submit", handleGoalSubmit);

async function handleGoalSubmit(event) {
  event.preventDefault();

  // the server checks everything; we just send what was typed
  const newGoal = {
    name: goalNameInput.value,
    target: goalTargetInput.value,
    whyNote: goalWhyInput.value,
  };

  goalButton.disabled = true;
  showMessage(goalMessage, "Saving...", "");

  try {
    const goal = await requestJson("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newGoal),
    });

    goalForm.reset();
    showMessage(goalMessage, "Goal \"" + goal.name + "\" created.", "success");
    await loadGoals();
    await loadSummary();
  } catch (error) {
    // keep what was typed so it can be fixed
    showMessage(goalMessage, error.message, "error");
  }

  goalButton.disabled = false;
}

// ---------- goal details ----------

async function openGoal(id) {
  selectedGoalId = id;
  detailsSection.hidden = false;
  contributionMessage.textContent = "";
  amountInput.value = "";

  try {
    const goal = await requestJson("/api/goals/" + id);
    showGoalDetails(goal);
    await loadHistory(id);
    await loadGoals(); // to highlight the chosen card
    detailsSection.scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    detailsHeading.textContent = "Goal details";
    showMessage(contributionMessage, error.message, "error");
  }
}

function showGoalDetails(goal) {
  detailsHeading.textContent = goal.name;
  detailsWhy.textContent = goal.why_note ? "Why I'm saving: " + goal.why_note : "";
  detailsSaved.textContent = formatMoney(goal.saved_cents);
  detailsRemaining.textContent = formatMoney(goal.remaining_cents);
  detailsTarget.textContent = formatMoney(goal.target_cents);
  detailsPercent.textContent = goal.percent + "%";
  detailsBar.style.width = Math.min(goal.percent, 100) + "%";
  detailsMotivation.textContent = motivation(goal);
}

async function loadHistory(id) {
  historyStatus.textContent = "Loading contributions...";
  historyList.textContent = "";

  try {
    const contributions = await requestJson("/api/goals/" + id + "/contributions");

    if (contributions.length === 0) {
      historyStatus.textContent = "No contributions yet.";
      return;
    }
    historyStatus.textContent = "";

    for (const contribution of contributions) {
      const item = document.createElement("li");
      // only show the date part (yyyy-mm-dd)
      item.textContent =
        formatMoney(contribution.amount_cents) + " on " + contribution.created_at.slice(0, 10);
      historyList.appendChild(item);
    }
  } catch (error) {
    historyStatus.textContent = error.message;
  }
}

// ---------- add a contribution ----------

contributionForm.addEventListener("submit", handleContributionSubmit);

async function handleContributionSubmit(event) {
  event.preventDefault();

  if (selectedGoalId === null) {
    showMessage(contributionMessage, "Choose a goal first.", "error");
    return;
  }

  contributionButton.disabled = true;
  showMessage(contributionMessage, "Saving...", "");

  try {
    const goal = await requestJson("/api/goals/" + selectedGoalId + "/contributions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountInput.value }),
    });

    contributionForm.reset();
    showMessage(contributionMessage, "Contribution saved.", "success");
    showGoalDetails(goal);
    await loadHistory(selectedGoalId);
    await loadGoals();
    await loadSummary();
  } catch (error) {
    showMessage(contributionMessage, error.message, "error");
  }

  contributionButton.disabled = false;
}

// ---------- start ----------
loadSummary();
loadGoals();
