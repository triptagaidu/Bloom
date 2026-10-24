// Habits are stored in the database, one set of ticks per week (Monday to Sunday).
// The table always shows the CURRENT week. When a new Monday arrives it starts empty by itself,
// and the finished week moves into "Past weeks" below the table.
const habitRows = document.getElementById("habitRows");
const habitForm = document.getElementById("habitForm");
document.getElementById("addHabitBtn").addEventListener("click", () => { habitForm.classList.remove("hidden"); document.getElementById("habitName").focus(); });
document.getElementById("cancelHabit").addEventListener("click", () => habitForm.classList.add("hidden"));
habitForm.addEventListener("submit", async event => {
  event.preventDefault();
  const name = document.getElementById("habitName").value.trim();
  if (!name) return;
  try {
    const habit = await api("/habits", { method: "POST", body: { name } });
    appData.habits.push(habit);
    habitForm.reset(); habitForm.classList.add("hidden"); renderHabits(); updateDashboard(); showToast("A new little goal has been planted ✿");
  } catch (error) { showToast(error.message); }
});

function renderHabits() {
  const week = weekStartOf(); // the Monday of this week
  document.getElementById("weekLabel").textContent = `Week ${weekNumber(week)} · ${shortDate(week)} – ${shortDate(addDays(week, 6))}`;
  habitRows.innerHTML = "";
  appData.habits.forEach(habit => {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td"); nameCell.textContent = habit.name; row.appendChild(nameCell);
    DAYS.forEach(day => {
      const cell = document.createElement("td");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox"; checkbox.className = "habit-check"; checkbox.checked = Boolean(habit.weeks?.[week]?.[day]);
      checkbox.setAttribute("aria-label", `${habit.name}, ${day}`);
      checkbox.addEventListener("change", async () => {
        const checked = checkbox.checked;
        try {
          await api(`/habits/${habit.id}`, { method: "PATCH", body: { week, day, checked } });
          habit.weeks ||= {}; habit.weeks[week] ||= {}; habit.weeks[week][day] = checked;
        } catch (error) { showToast(error.message); }
        renderHabits(); updateDashboard(); // redrawing also undoes the tick if saving failed
      });
      cell.appendChild(checkbox); row.appendChild(cell);
    });
    const actionCell = document.createElement("td");
    const remove = document.createElement("button"); remove.className = "delete-button"; remove.textContent = "×"; remove.title = `Delete ${habit.name}`;
    remove.addEventListener("click", async () => {
      if (!confirm(`Remove “${habit.name}” from your habit list? Its past weeks will be removed too.`)) return;
      try {
        await api(`/habits/${habit.id}`, { method: "DELETE" });
        appData.habits = appData.habits.filter(item => item.id !== habit.id);
        renderHabits(); updateDashboard();
      } catch (error) { showToast(error.message); }
    });
    actionCell.appendChild(remove); row.appendChild(actionCell); habitRows.appendChild(row);
  });
  const total = appData.habits.length * 7;
  const done = appData.habits.reduce((sum, habit) => sum + ticksIn(habit, week), 0);
  const percent = total ? Math.round(done / total * 100) : 0;
  document.getElementById("weeklyPercent").textContent = `${percent}%`;
  document.getElementById("habitsDone").textContent = done;
  document.getElementById("habitCount").textContent = appData.habits.length;
  renderWeekHistory();
}

// "Past weeks": every finished week that had at least one tick, newest first.
function renderWeekHistory() {
  const holder = document.getElementById("weekHistory");
  holder.innerHTML = "";
  const thisWeek = weekStartOf();
  const finishedWeeks = new Set();
  appData.habits.forEach(habit => Object.keys(habit.weeks || {}).forEach(week => { if (week < thisWeek && ticksIn(habit, week) > 0) finishedWeeks.add(week); }));
  if (!finishedWeeks.size) { holder.className = "week-history empty-state"; holder.textContent = "Your finished weeks will appear here. A new week starts every Monday."; return; }
  holder.className = "week-history";

  [...finishedWeeks].sort().reverse().forEach(week => {
    const weekEnd = addDays(week, 6);
    const habits = appData.habits.filter(habit => localDate(new Date(habit.createdAt)) <= weekEnd); // habits that existed that week
    const done = habits.reduce((sum, habit) => sum + ticksIn(habit, week), 0);
    const total = habits.length * 7;
    const percent = total ? Math.round(done / total * 100) : 0;

    const item = document.createElement("details"); item.className = "week-item";
    const summary = document.createElement("summary");
    const title = document.createElement("strong"); title.textContent = `Week ${weekNumber(week)}`;
    const range = document.createElement("span"); range.className = "week-range"; range.textContent = `${shortDate(week)} to ${shortDate(weekEnd)}`;
    const score = document.createElement("em"); score.textContent = `${done}/${total} · ${percent}%`;
    summary.append(title, range, score);
    const list = document.createElement("ul"); list.className = "week-detail";
    habits.forEach(habit => {
      const line = document.createElement("li");
      const name = document.createElement("span"); name.textContent = habit.name;
      const days = document.createElement("small"); days.textContent = `${ticksIn(habit, week)}/7 · ${DAYS.filter(day => habit.weeks?.[week]?.[day]).join(" ") || "no ticks"}`;
      line.append(name, days); list.appendChild(line);
    });
    item.append(summary, list); holder.appendChild(item);
  });
}

document.getElementById("clearHabitChecks").addEventListener("click", async () => {
  if (!confirm("Clear this week's habit ticks? Past weeks are not affected.")) return;
  const week = weekStartOf();
  try {
    await api("/habits/clear", { method: "POST", body: { week } });
    appData.habits.forEach(habit => { if (habit.weeks) delete habit.weeks[week]; });
    renderHabits(); updateDashboard(); showToast("This week’s ticks have been cleared.");
  } catch (error) { showToast(error.message); }
});
