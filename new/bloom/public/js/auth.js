// Login / sign-up screen, logout, and the code that starts the app once you're signed in.
const authOverlay = document.getElementById("authOverlay");
const authForm = document.getElementById("authForm");
const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authError = document.getElementById("authError");
const authSubmit = document.getElementById("authSubmit");
const logoutBtn = document.getElementById("logoutBtn");
let authMode = "login";

function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === "register";
  document.getElementById("authTitle").textContent = signup ? "Create your space" : "Welcome back";
  document.getElementById("authSubtitle").textContent = signup ? "A private little corner, just for you." : "Log in to open your little corner.";
  document.getElementById("authNameLabel").classList.toggle("hidden", !signup);
  authName.required = signup;
  authPassword.autocomplete = signup ? "new-password" : "current-password";
  authSubmit.textContent = signup ? "Create account ✧" : "Log in ✧";
  document.getElementById("authSwitchText").textContent = signup ? "Already have an account?" : "New here?";
  document.getElementById("authSwitch").textContent = signup ? "Log in" : "Create an account";
  authError.textContent = "";
}
document.getElementById("authSwitch").addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));

function showAuth(message = "") {
  authOverlay.classList.remove("hidden");
  document.body.classList.add("locked");
  logoutBtn.classList.add("hidden");
  authError.textContent = message;
}
function hideAuth() {
  authOverlay.classList.add("hidden");
  document.body.classList.remove("locked");
  logoutBtn.classList.remove("hidden");
}

// Called once we know who you are.
async function startApp(user) {
  currentUser = user;
  document.getElementById("welcomeTitle").firstChild.textContent = `Hello, ${user.name} `; // textContent keeps names safe
  await loadAllData();
  renderAll();
  hideAuth();
}

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  authError.textContent = "";
  authSubmit.disabled = true;
  try {
    const body = { email: authEmail.value, password: authPassword.value };
    if (authMode === "register") { body.name = authName.value; body.today = localDate(); }
    const { user } = await api(authMode === "login" ? "/auth/login" : "/auth/register", { method: "POST", body });
    authForm.reset();
    await startApp(user);
  } catch (error) {
    authError.textContent = error.message;
  } finally {
    authSubmit.disabled = false;
  }
});

logoutBtn.addEventListener("click", async () => {
  try { await api("/auth/logout", { method: "POST" }); } catch {}
  clearAppData();
  resetJournalEditor();
  goToPage("dashboard");
  showAuth();
});

// On page load: are we already logged in?
(async function init() {
  setAuthMode("login");
  if (location.protocol === "file:") {
    showAuth("Bloom now has a server. Run “npm start”, then open http://localhost:5000 in your browser instead of opening this file directly.");
    return;
  }
  try {
    const { user } = await api("/auth/me");
    await startApp(user);
  } catch (error) {
    showAuth(error.status === 401 ? "" : error.message);
  }
})();
