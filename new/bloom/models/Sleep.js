const mongoose = require("mongoose");
const applyCleanJSON = require("../lib/toJSON");
const { MOODS } = require("../lib/validate");

const sleepSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD, the day the sleep ended
    bedtime: { type: String, required: true }, // HH:MM
    wake: { type: String, required: true }, // HH:MM
    duration: { type: Number, required: true, min: 0, max: 24 }, // hours
    mood: { type: String, enum: MOODS, default: "Okay" },
  },
  { timestamps: true }
);
// One entry per person per date (saving the same date again updates it).
sleepSchema.index({ user: 1, date: 1 }, { unique: true });
applyCleanJSON(sleepSchema);

module.exports = mongoose.model("Sleep", sleepSchema);
