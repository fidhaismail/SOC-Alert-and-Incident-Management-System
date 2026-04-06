const jwt = require("jsonwebtoken");

module.exports = (req) => {
  if (req.user) {
    return req.user;
  }

  const authHeader = req.headers?.authorization;
  const jwtSecret = process.env.JWT_SECRET;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader;

  if (!token || !jwtSecret) {
    return null;
  }

  try {
    return jwt.verify(token, jwtSecret);
  } catch (err) {
    return null;
  }
};
