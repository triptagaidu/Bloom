const mongoose = require("mongoose");
const applyCleanJSON = require("../lib/toJSON");
const { JOURNAL_TYPES } = require("../lib/validate");

const journalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, trim: true, maxlength: 80, default: "A little thought" },
    text: { type: String, required: true, trim: true, maxlength: 10000 },
    type: { type: String, enum: JOURNAL_TYPES, default: "Journal" },
    date: { type: String, required: true }, // YYYY-MM-DD
  },
  { timestamps: true }
);
applyCleanJSON(journalSchema);

module.exports = mongoose.model("Journal", journalSchema);
