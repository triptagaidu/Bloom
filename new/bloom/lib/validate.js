// Tiny validation helpers. Every value from the browser is checked here before it touches the database.
const mongoose = require("mongoose");

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MOODS = ["Peaceful", "Okay", "Tired", "Restless"];
const CATEGORIES = ["Strength", "Cardio", "Mobility", "Mindful", "Rest", "Other"];
const JOURNAL_TYPES = ["Journal", "Affirmation", "Gratitude", "To remember"];

// A real calendar date written as YYYY-MM-DD
function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// A date that falls on a Monday (weeks in Bloom run Monday to Sunday)
function isMonday(value) {
  return isDate(value) && new Date(`${value}T00:00:00Z`).getUTCDay() === 1;
}

// A time written as HH:MM (24-hour)
function isTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

// Returns a trimmed string, or null if it's not a string / empty / too long.
function cleanText(value, maxLength) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || text.length > maxLength) return null;
  return text;
}

// Hours slept. Handles sleep that crosses midnight (e.g. 23:00 -> 07:00 = 8h).
function getDuration(bedtime, wake) {
  const [bh, bm] = bedtime.split(":").map(Number);
  const [wh, wm] = wake.split(":").map(Number);
  let minutes = wh * 60 + wm - (bh * 60 + bm);
  if (minutes <= 0) minutes += 24 * 60;
  return minutes / 60;
}

// Express middleware: rejects ids that aren't valid MongoDB ids.
function validId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  next();
}

module.exports = { DAYS, MOODS, CATEGORIES, JOURNAL_TYPES, isDate, isMonday, isTime, cleanText, getDuration, validId };
