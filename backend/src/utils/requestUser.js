const jwt = require("jsonwebtoken");

module.exports = (req) => {
  if (req.user) {
    return req.user;
  }

  const token = req.headers?.authorization;
  const jwtSecret = process.env.JWT_SECRET;

  if (!token || !jwtSecret) {
    return null;
  }

  try {
    return jwt.verify(token, jwtSecret);
  } catch (err) {
    return null;
  }
};
