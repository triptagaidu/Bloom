// Shared app behaviour: page navigation, greeting, theme, toast messages and the in-memory data copy.
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// appData is a working copy of what's stored in the database.
// It starts empty and is filled by loadAllData() after you log in.
let appData = { habits: [], sleep: [], workouts: [], workoutHistory: [], journal: [] };
let currentUser = null; // who is logged in (set in auth.js)

async function loadAllData() {
  const today = localDate();
  const [habits, sleep, workouts, workoutHistory, journal] = await Promise.all([
    api("/habits"),
    api("/sleep"),
    api(`/workouts?date=${today}`), // today's movement list
    api(`/workouts/history?before=${today}`), // earlier days you moved
    api("/journal")
  ]);
  appData = { habits, sleep, workouts, workoutHistory, journal };
}
function clearAppData() { appData = { habits: [], sleep: [], workouts: [], workoutHistory: [], journal: [] }; currentUser = null; }

function localDate(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

// ---- Week helpers (a Bloom week runs Monday to Sunday) ----
// The Monday that starts the week containing `date`, e.g. "2026-10-19"
function weekStartOf(date = new Date()) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7)); // step back to Monday
  return localDate(day);
}
function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDate(date);
}
// 2026-10-19 -> "19/10/26"
function shortDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "2-digit" });
}
// Week 1 is the week you created your account.
function weekNumber(weekStart) {
  const first = weekStartOf(currentUser ? new Date(currentUser.createdAt) : new Date());
  const weeks = (new Date(`${weekStart}T12:00:00`) - new Date(`${first}T12:00:00`)) / (7 * 24 * 60 * 60 * 1000);
  return Math.max(1, Math.round(weeks) + 1);
}
// How many days of that week this habit was ticked
function ticksIn(habit, weekStart) {
  return DAYS.filter(day => habit.weeks?.[weekStart]?.[day]).length;
}
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2300);
}
function goToPage(pageId) {
  document.querySelectorAll(".page").forEach(page => page.classList.toggle("active-page", page.id === pageId));
  document.querySelectorAll(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.page === pageId));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => goToPage(button.dataset.page)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => goToPage(button.dataset.go)));
document.getElementById("todayDate").textContent = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
document.getElementById("journalDate").textContent = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date());

// Theme is a per-device choice, so it stays in localStorage (it isn't personal data).
document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  document.getElementById("themeToggle").textContent = dark ? "☀" : "☾";
  try { localStorage.setItem("bloom-theme", dark ? "dark" : "light"); } catch {}
  if (typeof renderSleepChart === "function") renderSleepChart();
});
try {
  if (localStorage.getItem("bloom-theme") === "dark") {
    document.body.classList.add("dark"); document.getElementById("themeToggle").textContent = "☀";
  }
} catch {}

function updateDashboard() {
  const thisWeek = weekStartOf();
  const allTicks = appData.habits.reduce((sum, habit) => sum + ticksIn(habit, thisWeek), 0);
  const totalTicks = appData.habits.length * 7;
  const percent = totalTicks ? Math.round(allTicks / totalTicks * 100) : 0;
  document.getElementById("habitSummary").textContent = `${percent}% complete`;
  document.getElementById("habitBar").style.width = `${percent}%`;
  const today = localDate();
  const todayWorkouts = appData.workouts.filter(item => item.date === today);
  document.getElementById("workoutSummary").textContent = `${todayWorkouts.filter(item => item.done).length} done today`;
  document.getElementById("journalSummary").textContent = appData.journal.length ? `${appData.journal.length} saved page${appData.journal.length === 1 ? "" : "s"}` : "Your thoughts belong here";
  if (appData.sleep.length) {
    const latest = [...appData.sleep].sort((a,b) => b.date.localeCompare(a.date))[0];
    document.getElementById("sleepSummary").textContent = `${latest.duration.toFixed(1)} hours · latest night`;
  } else document.getElementById("sleepSummary").textContent = "No sleep logged yet";
}

// Draw every page from appData.
function renderAll() {
  renderHabits(); renderSleep(); renderWorkouts(); renderWorkoutHistory(); renderJournal(); updateDashboard();
}
