const express = require("express");
const Journal = require("../models/Journal");
const { JOURNAL_TYPES, isDate, cleanText, validId } = require("../lib/validate");

const router = express.Router();

// Pulls title / text / type out of the request, or returns an error message.
function readEntry(body) {
  const text = cleanText(body.text, 10000);
  if (!text) return { error: "Write something first (up to 10,000 characters)." };
  const title = body.title === undefined || body.title === "" ? "A little thought" : cleanText(body.title, 80);
  if (!title) return { error: "The title can be up to 80 characters." };
  const type = body.type === undefined ? "Journal" : body.type;
  if (!JOURNAL_TYPES.includes(type)) return { error: "Invalid page type." };
  return { title, text, type };
}

router.get("/", async (req, res) => {
  res.json(await Journal.find({ user: req.userId }).sort({ createdAt: -1, _id: -1 }).limit(1000));
});

router.post("/", async (req, res) => {
  const { error, ...fields } = readEntry(req.body);
  if (error) return res.status(400).json({ error });
  if (!isDate(req.body.date)) return res.status(400).json({ error: "Invalid date." });
  res.status(201).json(await Journal.create({ user: req.userId, ...fields, date: req.body.date }));
});

// Edit an existing page
router.put("/:id", validId, async (req, res) => {
  const { error, ...fields } = readEntry(req.body);
  if (error) return res.status(400).json({ error });
  const entry = await Journal.findOneAndUpdate({ _id: req.params.id, user: req.userId }, { $set: fields }, { new: true, runValidators: true });
  if (!entry) return res.status(404).json({ error: "Page not found." });
  res.json(entry);
});

router.delete("/:id", validId, async (req, res) => {
  const entry = await Journal.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!entry) return res.status(404).json({ error: "Page not found." });
  res.json({ ok: true });
});

module.exports = router;
