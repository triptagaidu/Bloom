// Start here: `npm start`
require("dotenv").config();
const mongoose = require("mongoose");
const createApp = require("./app");

const { MONGODB_URI, JWT_SECRET } = process.env;
const PORT = process.env.PORT || 5000;

if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.startsWith("replace-me")) {
  console.error("\n✗ Missing settings. Create a file named .env (copy .env.example) and fill in MONGODB_URI and JWT_SECRET.\n");
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
  .then(() => {
    console.log("✓ Connected to MongoDB");
    createApp().listen(PORT, () => console.log(`✓ Bloom is running → http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("\n✗ Could not connect to MongoDB:", err.message);
    console.error("  Check: the password in MONGODB_URI, and that your IP is allowed under Atlas → Network Access.\n");
    process.exit(1);
  });
