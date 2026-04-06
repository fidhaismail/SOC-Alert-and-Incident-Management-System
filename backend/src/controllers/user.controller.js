const pool = require("../config/db");
const bcrypt = require("bcrypt");
const logEntry = require("../utils/logger");
const {
  validateEmail,
  validatePassword,
  validateRole,
  validateText,
  validateId,
} = require("../utils/validators");

exports.createUser = async (req, res) => {
  const { password } = req.body;
  try {
    const user_name = validateText(req.body.user_name, "user_name", 2, 100);
    const email = validateEmail(req.body.email);
    validatePassword(password);
    const role = validateRole(req.body.role);

    const existing = await pool.query(
      "SELECT * FROM app_user WHERE email = $1",
      [email]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO app_user (user_name,email,password,role) VALUES ($1,$2,$3,$4)",
      [user_name, email, hashedPassword, role]
    );

    await logEntry(req.user.user_id, null, "CREATE_USER", "Admin created user");
    res.json({ message: "User created successfully" });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: err.message || "Invalid request" });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT user_id,user_name,email,role,locked_until,failed_login_attempts FROM app_user"
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAnalysts = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT user_id,user_name,email,role FROM app_user WHERE role = 'Analyst' ORDER BY user_id"
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteUser = async (req, res) => {
  const id = validateId(req.params.id, "user id");
  try {
    await pool.query("DELETE FROM app_user WHERE user_id = $1", [id]);
    await logEntry(req.user.user_id, null, "DELETE_USER", `Admin deleted user ${id}`);
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(400).json({ message: err.message || "Invalid request" });
  }
};
exports.updateUser = async (req, res) => {
  const id = validateId(req.params.id, "user id");

  try {
    const user_name = validateText(req.body.user_name, "user_name", 2, 100);
    const email = validateEmail(req.body.email);
    const role = validateRole(req.body.role);

    const result = await pool.query(
      `UPDATE app_user 
       SET user_name = $1, email = $2, role = $3 
       WHERE user_id = $4 
       RETURNING user_id, user_name, email, role`,
      [user_name, email, role, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    await logEntry(req.user.user_id, null, "UPDATE_USER", "Admin updated user");

    res.json({
      message: "User updated successfully",
      user: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(400).json({ message: err.message || "Invalid request" });
  }
};
