const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Habit = require("../models/Habit");
const Workout = require("../models/Workout");
const requireAuth = require("../middleware/auth");
const { isDate, cleanText } = require("../lib/validate");

const router = express.Router();
const COST = 12; // how slow (and so how hard to crack) password hashing is
const WEEK = 7 * 24 * 60 * 60 * 1000;
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", COST); // keeps login timing the same for unknown emails

const STARTER_HABITS = ["Drink enough water", "Study / learning", "Workout or stretch", "Read for 20 minutes", "Self-care"];
const STARTER_WORKOUTS = [
  ["Strength training", "Strength"],
  ["Cardio or a brisk walk", "Cardio"],
  ["Stretching & mobility", "Mobility"],
  ["Abs / core", "Strength"],
  ["Rest & recovery", "Rest"],
];

function setLoginCookie(res, userId) {
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: String(userId), expiresIn: "7d" });
  res.cookie("bloom_token", token, {
    httpOnly: true, // JavaScript in the page can't read it
    sameSite: "lax", // not sent from other websites' forms
    secure: process.env.NODE_ENV === "production", // HTTPS-only once deployed
    maxAge: WEEK,
  });
}

// Create an account
router.post("/register", async (req, res) => {
  const name = cleanText(req.body.name, 40);
  const email = cleanText(req.body.email, 254)?.toLowerCase();
  const password = req.body.password;

  if (!name) return res.status(400).json({ error: "Please enter your name (up to 40 characters)." });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Please enter a valid email." });
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: "Password must be 8 to 72 characters." });
  }
  if (await User.exists({ email })) return res.status(409).json({ error: "That email already has an account. Try logging in." });

  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, COST) });

  // Give every new account the same starter habits and movement menu the prototype had.
  const today = isDate(req.body.today) ? req.body.today : new Date().toISOString().slice(0, 10);
  await Habit.insertMany(STARTER_HABITS.map((habitName) => ({ user: user._id, name: habitName, days: {} })));
  await Workout.insertMany(
    STARTER_WORKOUTS.map(([workoutName, category]) => ({ user: user._id, name: workoutName, category, done: false, date: today }))
  );

  setLoginCookie(res, user._id);
  res.status(201).json({ user });
});

// Log in
router.post("/login", async (req, res) => {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  const user = email ? await User.findOne({ email }) : null;
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ error: "Incorrect email or password." });

  setLoginCookie(res, user._id);
  res.json({ user });
});

// Log out
router.post("/logout", (req, res) => {
  res.clearCookie("bloom_token", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.json({ ok: true });
});

// Who am I? (the frontend calls this on page load to see if you're still logged in)
router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: "Please log in" });
  res.json({ user });
});

module.exports = router;
