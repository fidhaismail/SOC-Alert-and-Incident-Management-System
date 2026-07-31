const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const token = req.headers.authorization;// this line retrieves the JWT token from the Authorization header of the incoming request. The client is expected to include the token in the Authorization header when making requests to protected routes. If the token is not provided, we will return a 401 Unauthorized response indicating that no token was provided.

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return res.status(500).json({ message: "JWT secret is not configured" });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    next();// 
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};
