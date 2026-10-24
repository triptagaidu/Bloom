// Workouts can be added and removed. Completion is tracked for today and saved in the database.
const workoutForm = document.getElementById("workoutForm");
document.getElementById("addWorkoutBtn").addEventListener("click", () => { workoutForm.classList.remove("hidden"); document.getElementById("workoutName").focus(); });
document.getElementById("cancelWorkout").addEventListener("click", () => workoutForm.classList.add("hidden"));
workoutForm.addEventListener("submit", async event => {
  event.preventDefault();
  const name = document.getElementById("workoutName").value.trim();
  if (!name) return;
  try {
    const item = await api("/workouts", { method: "POST", body: { name, category: document.getElementById("workoutCategory").value, date: localDate() } });
    appData.workouts.push(item);
    workoutForm.reset(); workoutForm.classList.add("hidden"); renderWorkouts(); updateDashboard(); showToast("Added to your movement menu ♡");
  } catch (error) { showToast(error.message); }
});
function renderWorkouts() {
  const list = document.getElementById("workoutList"); list.innerHTML = "";
  const today = localDate();
  const todayItems = appData.workouts.filter(item => item.date === today);
  if (!todayItems.length) { list.className = "workout-list empty-state"; list.textContent = "No activities yet. Add one that feels good."; }
  else {
    list.className = "workout-list";
    todayItems.forEach(item => {
      const card = document.createElement("div"); card.className = `workout-item${item.done ? " completed" : ""}`;
      const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = item.done; checkbox.setAttribute("aria-label", `Complete ${item.name}`);
      checkbox.addEventListener("change", async () => {
        const done = checkbox.checked;
        try {
          await api(`/workouts/${item.id}`, { method: "PATCH", body: { done } });
          item.done = done;
        } catch (error) { showToast(error.message); }
        renderWorkouts(); updateDashboard(); // redrawing also undoes the tick if saving failed
      });
      const text = document.createElement("div"); text.className = "workout-copy";
      const name = document.createElement("div"); name.className = "workout-name"; name.textContent = item.name;
      const meta = document.createElement("div"); meta.className = "workout-meta"; meta.textContent = item.category;
      text.append(name, meta);
      const remove = document.createElement("button"); remove.className = "workout-delete"; remove.textContent = "×"; remove.title = "Remove activity";
      remove.addEventListener("click", async () => {
        try {
          await api(`/workouts/${item.id}`, { method: "DELETE" });
          appData.workouts = appData.workouts.filter(row => row.id !== item.id);
          renderWorkouts(); updateDashboard();
        } catch (error) { showToast(error.message); }
      });
      card.append(checkbox, text, remove); list.appendChild(card);
    });
  }
  const done = todayItems.filter(item => item.done).length;
  const percent = todayItems.length ? Math.round(done / todayItems.length * 100) : 0;
  document.getElementById("workoutProgressTitle").textContent = `${done} of ${todayItems.length} activities completed`;
  document.getElementById("workoutPercent").textContent = `${percent}%`;
  document.getElementById("workoutRing").style.background = `conic-gradient(#a79ad8 ${percent}%, #e8e2f5 ${percent}%)`;
}

// The movement diary: each earlier day you moved, with what you completed.
// (Today's ticks save the moment you tap them and join the diary tomorrow.)
function renderWorkoutHistory() {
  const holder = document.getElementById("workoutHistory");
  holder.innerHTML = "";
  if (!appData.workoutHistory.length) { holder.className = "workout-history empty-state"; holder.textContent = "Days you moved will be saved here, starting tomorrow."; return; }
  holder.className = "workout-history";
  appData.workoutHistory.forEach(day => {
    const card = document.createElement("div"); card.className = "history-day";
    const head = document.createElement("div"); head.className = "history-head";
    const date = document.createElement("strong");
    date.textContent = new Date(`${day.date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    const count = document.createElement("span"); count.textContent = `${day.done} of ${day.total} done`;
    head.append(date, count);
    const chips = document.createElement("div"); chips.className = "history-chips";
    day.items.forEach(item => {
      const chip = document.createElement("span"); chip.className = "history-chip"; chip.textContent = `✓ ${item.name}`; chip.title = item.category;
      chips.appendChild(chip);
    });
    card.append(head, chips); holder.appendChild(card);
  });
}
