const pool = require("../config/db");

// GET user by email
const getUserByEmail = async (
    email
) => {

    const result = await pool.query(
        `SELECT *
         FROM app_user
         WHERE email = $1`,
        [email]
    );

    return result.rows[0];
};

// CREATE user
const createUser = async (
    user_name,
    email,
    password,
    role
) => {

    await pool.query(
        `INSERT INTO app_user
        (user_name, email, password, role)
        VALUES ($1, $2, $3, $4)`,
        [user_name, email, password, role]
    );
};

// GET all users
const getUsers = async () => {

    const result = await pool.query(
        `SELECT
            user_id,
            user_name,
            email,
            role
         FROM app_user`
    );

    return result.rows;
};

// GET analysts
const getAnalysts = async () => {

    const result = await pool.query(
        `SELECT
            user_id,
            user_name,
            email,
            role
         FROM app_user
         WHERE role = 'Analyst'
         ORDER BY user_id`
    );

    return result.rows;
};

// DELETE user
const deleteUser = async (id) => {

    await pool.query(
        `DELETE FROM app_user
         WHERE user_id = $1`,
        [id]
    );
};

// UPDATE user
const updateUser = async (
    id,
    user_name,
    email,
    role
) => {

    const result = await pool.query(
        `UPDATE app_user
         SET
            user_name = $1,
            email = $2,
            role = $3
         WHERE user_id = $4
         RETURNING
            user_id,
            user_name,
            email,
            role`,
        [user_name, email, role, id]
    );

    return result.rows[0];
};

module.exports = {
    getUserByEmail,
    createUser,
    getUsers,
    getAnalysts,
    deleteUser,
    updateUser
};