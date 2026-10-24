const mongoose = require("mongoose");
const applyCleanJSON = require("../lib/toJSON");

// weeks keeps every week's ticks, keyed by the Monday that starts the week:
//   { "2026-10-19": { Mon: true, Wed: true }, "2026-10-26": { Tue: true } }
// A new week simply has no entry yet, so it starts empty and old weeks stay saved.
const habitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    weeks: { type: Object, default: {} },
  },
  { timestamps: true, minimize: false }
);
applyCleanJSON(habitSchema);

module.exports = mongoose.model("Habit", habitSchema);
