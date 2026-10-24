const jwt = require("jsonwebtoken");

// Put this in front of any route that needs a logged-in user.
// Think of it as the bouncer: no valid cookie, no entry.
module.exports = function requireAuth(req, res, next) {
  const token = req.cookies?.bloom_token;
  if (!token) return res.status(401).json({ error: "Please log in" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: "Your session has expired. Please log in again." });
  }
};
