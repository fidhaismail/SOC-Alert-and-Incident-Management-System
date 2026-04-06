const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const logEntry = require("../utils/logger");
const { validateEmail } = require("../utils/validators");

const LOCK_THRESHOLD = 5;
const LOCK_MINUTES = 15;

exports.login = async (req, res) => {
  const { password } = req.body;

  try {
    const email = validateEmail(req.body.email);
    if (typeof password !== "string" || password.length === 0) {
      return res.status(400).json({ message: "password is required" });
    }

    const result = await pool.query(
      "SELECT * FROM app_user WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      await logEntry(1, null, "LOGIN_FAILED", `Login failed for ${email}: user not found`).catch(() => {});
      return res.status(404).json({ message: "User not found" });
    }

    const user = result.rows[0];
    const now = new Date();
    if (user.locked_until && new Date(user.locked_until) > now) {
      await logEntry(user.user_id, null, "LOGIN_LOCKED", `Blocked login for locked user ${email}`).catch(() => {});
      return res.status(423).json({ message: "Account is locked. Contact administrator." });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      const attempts = Number(user.failed_login_attempts || 0) + 1;
      if (attempts >= LOCK_THRESHOLD) {
        const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        await pool.query(
          "UPDATE app_user SET failed_login_attempts = $1, locked_until = $2 WHERE user_id = $3",
          [attempts, lockedUntil, user.user_id]
        );
        await logEntry(user.user_id, null, "LOGIN_LOCKED", `Account locked after failed login attempts for ${email}`).catch(() => {});
        return res.status(423).json({ message: "Account locked due to failed login attempts" });
      }

      await pool.query(
        "UPDATE app_user SET failed_login_attempts = $1 WHERE user_id = $2",
        [attempts, user.user_id]
      );
      await logEntry(user.user_id, null, "LOGIN_FAILED", `Invalid password for ${email}`).catch(() => {});
      return res.status(401).json({ message: "Invalid password" });
    }

    if (Number(user.failed_login_attempts || 0) > 0 || user.locked_until) {
      await pool.query(
        "UPDATE app_user SET failed_login_attempts = 0, locked_until = NULL WHERE user_id = $1",
        [user.user_id]
      );
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return res.status(500).json({ message: "JWT secret is not configured" });
    }

    const token = jwt.sign(
      { user_id: user.user_id, role: user.role },
      jwtSecret,
      { expiresIn: "1h" }
    );

    await logEntry(user.user_id, null, "LOGIN_SUCCESS", `User ${email} logged in`).catch(() => {});
    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || "Server error" });
  }
};
