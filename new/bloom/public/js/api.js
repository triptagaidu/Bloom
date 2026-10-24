// The messenger between the page and the server.
// Usage:  const habits = await api("/habits");
//         await api("/habits", { method: "POST", body: { name: "Read" } });
async function api(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: "same-origin", // sends the login cookie
    });
  } catch {
    throw new Error("Can't reach the Bloom server. Is it running? (npm start)");
  }

  let data = null;
  try { data = await response.json(); } catch { /* not JSON */ }

  if (data === null) {
    // The reply wasn't from the Bloom server (e.g. Live Server on another port).
    const error = new Error("This page isn't being served by the Bloom server. Open http://localhost:5000 instead.");
    error.status = response.status;
    throw error;
  }
  if (response.status === 401 && !path.startsWith("/auth/")) showAuth(); // session ended -> back to the login screen
  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}
