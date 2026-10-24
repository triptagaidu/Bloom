const express = require("express");
const Workout = require("../models/Workout");
const { CATEGORIES, isDate, cleanText, validId } = require("../lib/validate");

const router = express.Router();

// The movement diary: every earlier day you completed something, newest first.
// GET /api/workouts/history?before=2026-10-24   (before = today's date)
router.get("/history", async (req, res) => {
  const { before } = req.query;
  if (!isDate(before)) return res.status(400).json({ error: "Please provide a valid date." });

  const rows = await Workout.find({ user: req.userId, date: { $lt: before } })
    .sort({ date: -1, createdAt: 1, _id: 1 })
    .limit(2000);

  const days = new Map();
  for (const row of rows) {
    if (!days.has(row.date)) days.set(row.date, { date: row.date, total: 0, done: 0, items: [] });
    const day = days.get(row.date);
    day.total += 1;
    if (row.done) {
      day.done += 1;
      day.items.push({ id: String(row._id), name: row.name, category: row.category });
    }
  }
  // Only days where you actually did something, last 90 days of activity
  res.json([...days.values()].filter((day) => day.done > 0).slice(0, 90));
});

// Today's activities: GET /api/workouts?date=2026-10-24
// If nothing exists for that day yet, yesterday's menu is copied over (unticked),
// so your movement menu doesn't vanish every morning.
router.get("/", async (req, res) => {
  const { date } = req.query;
  if (!isDate(date)) return res.status(400).json({ error: "Please provide a valid date." });

  const sortOrder = { createdAt: 1, _id: 1 };
  const today = await Workout.find({ user: req.userId, date }).sort(sortOrder);
  if (today.length) return res.json(today);

  const lastDay = await Workout.findOne({ user: req.userId, date: { $lt: date } }).sort({ date: -1 });
  if (!lastDay) return res.json([]);
  const menu = await Workout.find({ user: req.userId, date: lastDay.date }).sort(sortOrder);
  const copies = await Workout.insertMany(
    menu.map((item) => ({ user: req.userId, name: item.name, category: item.category, done: false, date }))
  );
  res.json(copies);
});

router.post("/", async (req, res) => {
  const name = cleanText(req.body.name, 50);
  const { category, date } = req.body;
  if (!name) return res.status(400).json({ error: "Please name the activity (up to 50 characters)." });
  if (!CATEGORIES.includes(category) || !isDate(date)) return res.status(400).json({ error: "Invalid category or date." });
  res.status(201).json(await Workout.create({ user: req.userId, name, category, date, done: false }));
});

// Tick or untick: body is { done: true }
router.patch("/:id", validId, async (req, res) => {
  if (typeof req.body.done !== "boolean") return res.status(400).json({ error: "Invalid value." });
  const item = await Workout.findOneAndUpdate({ _id: req.params.id, user: req.userId }, { $set: { done: req.body.done } }, { new: true });
  if (!item) return res.status(404).json({ error: "Activity not found." });
  res.json(item);
});

router.delete("/:id", validId, async (req, res) => {
  const item = await Workout.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!item) return res.status(404).json({ error: "Activity not found." });
  res.json({ ok: true });
});

module.exports = router;
