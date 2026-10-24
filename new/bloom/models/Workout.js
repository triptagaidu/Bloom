const mongoose = require("mongoose");
const applyCleanJSON = require("../lib/toJSON");
const { CATEGORIES } = require("../lib/validate");

const workoutSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    category: { type: String, enum: CATEGORIES, default: "Other" },
    done: { type: Boolean, default: false },
    date: { type: String, required: true }, // YYYY-MM-DD
  },
  { timestamps: true }
);
workoutSchema.index({ user: 1, date: 1 });
applyCleanJSON(workoutSchema);

module.exports = mongoose.model("Workout", workoutSchema);
