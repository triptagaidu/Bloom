const express = require("express");
const Sleep = require("../models/Sleep");
const { MOODS, isDate, isTime, getDuration, validId } = require("../lib/validate");

const router = express.Router();

router.get("/", async (req, res) => {
  res.json(await Sleep.find({ user: req.userId }).sort({ date: -1 }).limit(1000));
});

// Save a night. If that date already has an entry, it's updated instead (same as the prototype).
router.post("/", async (req, res) => {
  const { date, bedtime, wake, mood } = req.body;
  if (!isDate(date) || !isTime(bedtime) || !isTime(wake)) return res.status(400).json({ error: "Please check the date and sleep times." });
  if (mood !== undefined && !MOODS.includes(mood)) return res.status(400).json({ error: "Invalid mood." });

  // The server works out the duration itself rather than trusting the browser.
  const duration = getDuration(bedtime, wake);
  const entry = await Sleep.findOneAndUpdate(
    { user: req.userId, date },
    { $set: { bedtime, wake, duration, mood: mood || "Okay" } },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
  res.status(201).json(entry);
});

router.delete("/:id", validId, async (req, res) => {
  const entry = await Sleep.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!entry) return res.status(404).json({ error: "Entry not found." });
  res.json({ ok: true });
});

module.exports = router;
