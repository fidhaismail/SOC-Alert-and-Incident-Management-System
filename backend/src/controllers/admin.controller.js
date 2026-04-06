const pool = require("../config/db");
const logEntry = require("../utils/logger");
const { validateId } = require("../utils/validators");

exports.unlockUser = async (req, res) => {
  try {
    const id = validateId(req.params.id, "user id");
    const result = await pool.query(
      "UPDATE app_user SET failed_login_attempts = 0, locked_until = NULL WHERE user_id = $1 RETURNING user_id",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    await logEntry(req.user.user_id, null, "UNLOCK_USER", `Admin unlocked user ${id}`);
    return res.json({ message: "User unlocked successfully" });
  } catch (err) {
    return res.status(400).json({ message: err.message || "Invalid request" });
  }
};

exports.triggerBackup = async (req, res) => {
  try {
    const stamp = new Date().toISOString();
    await logEntry(req.user.user_id, null, "BACKUP_TRIGGERED", `Backup trigger requested at ${stamp}`);
    return res.json({
      message: "Backup trigger recorded",
      note: "Configure scheduled pg_dump backups at infrastructure level.",
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
};
