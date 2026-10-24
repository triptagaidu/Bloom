const express = require("express");
const Habit = require("../models/Habit");
const { DAYS, isMonday, cleanText, validId } = require("../lib/validate");

const router = express.Router();

// Every query below includes { user: req.userId } so people can only ever touch their own data.

router.get("/", async (req, res) => {
  res.json(await Habit.find({ user: req.userId }).sort({ createdAt: 1, _id: 1 }));
});

router.post("/", async (req, res) => {
  const name = cleanText(req.body.name, 60);
  if (!name) return res.status(400).json({ error: "Please give your habit a name (up to 60 characters)." });
  res.status(201).json(await Habit.create({ user: req.userId, name, weeks: {} }));
});

// Clear the ticks of ONE week (other weeks stay saved).
// Body: { week: "2026-10-19" } - the Monday that starts the week.
// (Defined before "/:id" so "clear" isn't read as an id.)
router.post("/clear", async (req, res) => {
  const { week } = req.body;
  if (!isMonday(week)) return res.status(400).json({ error: "Invalid week." });
  await Habit.updateMany({ user: req.userId }, { $unset: { [`weeks.${week}`]: "" } });
  res.json({ ok: true });
});

// Tick or untick one day of one week: body is { week: "2026-10-19", day: "Mon", checked: true }
router.patch("/:id", validId, async (req, res) => {
  const { week, day, checked } = req.body;
  if (!isMonday(week) || !DAYS.includes(day) || typeof checked !== "boolean") return res.status(400).json({ error: "Invalid week or day." });
  const habit = await Habit.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { $set: { [`weeks.${week}.${day}`]: checked } },
    { new: true }
  );
  if (!habit) return res.status(404).json({ error: "Habit not found." });
  res.json(habit);
});

router.delete("/:id", validId, async (req, res) => {
  const habit = await Habit.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!habit) return res.status(404).json({ error: "Habit not found." });
  res.json({ ok: true });
});

module.exports = router;
