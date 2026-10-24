// Journal entries are created with DOM methods and textContent so typed text is treated as text, not HTML.
const journalForm = document.getElementById("journalForm");
const journalSubmit = document.getElementById("journalSubmit");
const cancelJournalEdit = document.getElementById("cancelJournalEdit");
let editingJournalId = null; // set while you're editing an existing page

function resetJournalEditor() {
  editingJournalId = null;
  journalForm.reset();
  journalSubmit.textContent = "Save this page ♡";
  cancelJournalEdit.classList.add("hidden");
}
cancelJournalEdit.addEventListener("click", resetJournalEditor);

journalForm.addEventListener("submit", async event => {
  event.preventDefault();
  const text = document.getElementById("journalText").value.trim();
  if (!text) return;
  // An empty title is fine: the server fills in "A little thought".
  const body = { title: document.getElementById("journalTitle").value.trim(), text, type: document.getElementById("journalType").value };
  try {
    if (editingJournalId) {
      const updated = await api(`/journal/${editingJournalId}`, { method: "PUT", body });
      appData.journal = appData.journal.map(row => row.id === updated.id ? updated : row);
      showToast("Your page has been updated ✧");
    } else {
      const created = await api("/journal", { method: "POST", body: { ...body, date: localDate() } });
      appData.journal.unshift(created);
      showToast("Your page has been tucked away safely ✧");
    }
    resetJournalEditor(); renderJournal(); updateDashboard();
  } catch (error) { showToast(error.message); }
});

function renderJournal() {
  const holder = document.getElementById("journalEntries"); holder.innerHTML = "";
  if (!appData.journal.length) { holder.className = "journal-entries empty-state"; holder.textContent = "Your saved pages will appear here."; return; }
  holder.className = "journal-entries";
  appData.journal.forEach(entry => {
    const card = document.createElement("article"); card.className = "journal-entry";
    const head = document.createElement("div"); head.className = "journal-entry-head";
    const title = document.createElement("h3"); title.textContent = entry.title;
    const actions = document.createElement("div"); actions.className = "journal-entry-actions";
    const edit = document.createElement("button"); edit.textContent = "Edit"; edit.addEventListener("click", () => {
      // Load the page into the editor. Nothing is deleted - saving updates this same page.
      document.getElementById("journalTitle").value = entry.title;
      document.getElementById("journalType").value = entry.type;
      document.getElementById("journalText").value = entry.text;
      editingJournalId = entry.id;
      journalSubmit.textContent = "Update this page ♡";
      cancelJournalEdit.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" }); document.getElementById("journalText").focus();
    });
    const remove = document.createElement("button"); remove.textContent = "×"; remove.title = "Delete page"; remove.addEventListener("click", async () => {
      if (!confirm(`Delete “${entry.title}”?`)) return;
      try {
        await api(`/journal/${entry.id}`, { method: "DELETE" });
        appData.journal = appData.journal.filter(row => row.id !== entry.id);
        if (editingJournalId === entry.id) resetJournalEditor();
        renderJournal(); updateDashboard();
      } catch (error) { showToast(error.message); }
    });
    actions.append(edit, remove); head.append(title, actions);
    const body = document.createElement("p"); body.textContent = entry.text;
    const meta = document.createElement("small"); meta.textContent = `${entry.type} · ${new Date(`${entry.date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
    card.append(head, body, meta); holder.appendChild(card);
  });
}
