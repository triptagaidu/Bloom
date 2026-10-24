// Sleep duration handles sleep that crosses midnight; Chart.js draws the live-updating line.
const sleepDate = document.getElementById("sleepDate");
sleepDate.value = localDate();
const bedtimeInput = document.getElementById("bedtime");
const wakeInput = document.getElementById("wakeTime");
function getDuration(bed, wake) {
  if (!bed || !wake) return 0;
  const [bh, bm] = bed.split(":").map(Number), [wh, wm] = wake.split(":").map(Number);
  let minutes = (wh * 60 + wm) - (bh * 60 + bm);
  if (minutes <= 0) minutes += 24 * 60;
  return minutes / 60;
}
function formatDuration(hours) {
  const minutes = Math.round(hours * 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}
function updateDurationPreview() { document.getElementById("durationPreview").textContent = formatDuration(getDuration(bedtimeInput.value, wakeInput.value)); }
bedtimeInput.addEventListener("input", updateDurationPreview); wakeInput.addEventListener("input", updateDurationPreview);
let sleepChart;
function renderSleepChart() {
  const lastSeven = [...appData.sleep].sort((a,b) => a.date.localeCompare(b.date)).slice(-7);
  const dark = document.body.classList.contains("dark");
  const textColor = dark ? "#c4c0dd" : "#85829d";
  const canvas = document.getElementById("sleepChart");
  if (!canvas) return; // the "needs internet" message already replaced the chart
  if (sleepChart) sleepChart.destroy();
  if (typeof Chart === "undefined") {
    canvas.parentElement.innerHTML = "<p class='empty-state'>The chart needs an internet connection to load Chart.js.</p>";
    return;
  }
  sleepChart = new Chart(canvas, {
    type: "line",
    data: { labels: lastSeven.map(item => new Date(`${item.date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })), datasets: [{ label: "Hours slept", data: lastSeven.map(item => item.duration), borderColor: "#9b8bcf", backgroundColor: "rgba(155,139,207,.16)", fill: true, tension: .38, pointRadius: 4, pointBackgroundColor: "#9b8bcf" }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => `${context.parsed.y.toFixed(1)} hours` } } }, scales: { y: { beginAtZero: true, suggestedMax: 10, ticks: { color: textColor }, grid: { color: dark ? "#41415f" : "#eeeaf6" } }, x: { ticks: { color: textColor }, grid: { display: false } } } }
  });
}
function renderSleep() {
  const entries = [...appData.sleep].sort((a,b) => b.date.localeCompare(a.date));
  const log = document.getElementById("sleepLog"); log.innerHTML = "";
  if (!entries.length) { log.className = "sleep-log empty-state"; log.textContent = "Your sleep diary will appear here after your first entry."; }
  else {
    log.className = "sleep-log";
    entries.slice(0,8).forEach(entry => {
      const item = document.createElement("div"); item.className = "sleep-entry";
      const left = document.createElement("div");
      const date = document.createElement("strong"); date.textContent = new Date(`${entry.date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      const detail = document.createElement("small"); detail.textContent = `${entry.bedtime} → ${entry.wake} · ${entry.mood}`;
      left.append(date, detail);
      const right = document.createElement("strong"); right.textContent = formatDuration(entry.duration);
      const remove = document.createElement("button"); remove.className = "delete-button"; remove.textContent = "×"; remove.title = "Delete sleep entry";
      remove.addEventListener("click", async () => {
        try {
          await api(`/sleep/${entry.id}`, { method: "DELETE" });
          appData.sleep = appData.sleep.filter(row => row.id !== entry.id);
          renderSleep(); updateDashboard();
        } catch (error) { showToast(error.message); }
      });
      item.append(left, right, remove); log.appendChild(item);
    });
  }
  const values = entries.map(item => item.duration);
  document.getElementById("sleepEntries").textContent = values.length;
  document.getElementById("sleepAverage").textContent = values.length ? `${(values.reduce((a,b) => a+b,0)/values.length).toFixed(1)}h` : "—";
  document.getElementById("sleepBest").textContent = values.length ? `${Math.max(...values).toFixed(1)}h` : "—";
  renderSleepChart();
}
document.getElementById("sleepForm").addEventListener("submit", async event => {
  event.preventDefault();
  const date = sleepDate.value, bedtime = bedtimeInput.value, wake = wakeInput.value;
  const duration = getDuration(bedtime, wake);
  if (!date || !duration || duration > 24) { showToast("Please check the sleep times."); return; }
  try {
    // The server saves it (and updates the entry if this date already has one).
    const entry = await api("/sleep", { method: "POST", body: { date, bedtime, wake, mood: document.getElementById("sleepMood").value } });
    const index = appData.sleep.findIndex(item => item.date === entry.date);
    if (index >= 0) appData.sleep[index] = entry; else appData.sleep.push(entry);
    renderSleep(); updateDashboard(); showToast("Sleep entry saved. Sweet dreams ☾");
  } catch (error) { showToast(error.message); }
});
updateDurationPreview();
