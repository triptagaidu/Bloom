const mongoose = require("mongoose");
const applyCleanJSON = require("../lib/toJSON");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);
applyCleanJSON(userSchema);

module.exports = mongoose.model("User", userSchema);
