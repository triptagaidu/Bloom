// Builds the Express app (kept separate from server.js so tests can start it without a real database).
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");

const requireAuth = require("./middleware/auth");

function createApp() {
  const app = express();
  app.set("trust proxy", 1); // needed on hosts like Render so cookies and rate limits work behind their proxy

  // Security headers. The allow-list lets the page load Google Fonts and Chart.js, and nothing else.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
          styleSrc: ["'self'", "https://fonts.googleapis.com"],
          fontSrc: ["https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: null, // would break plain http://localhost
        },
      },
    })
  );
  app.use(express.json({ limit: "50kb" }));
  app.use((req, res, next) => { req.body ??= {}; next(); }); // Express 5 leaves body undefined when none is sent
  app.use(cookieParser());

  // Slow down password guessing: 20 login/register tries per 15 minutes per IP.
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many attempts. Please wait a few minutes." } });
  app.use("/api/auth/login", authLimiter);
  app.use("/api/auth/register", authLimiter);

  // API routes
  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/habits", requireAuth, require("./routes/habits"));
  app.use("/api/sleep", requireAuth, require("./routes/sleep"));
  app.use("/api/workouts", requireAuth, require("./routes/workouts"));
  app.use("/api/journal", requireAuth, require("./routes/journal"));
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

  // The frontend (index.html, css, js) is served from the "public" folder.
  app.use(express.static(path.join(__dirname, "public")));

  // Catches any error thrown above so the server doesn't crash or leak details.
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON." });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "That is too large." });
    console.error(err);
    res.status(500).json({ error: "Something went wrong on our side." });
  });

  return app;
}

module.exports = createApp;
