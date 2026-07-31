const pool = require("../config/db");// this line imports the database connection pool from the config directory. The pool is used to execute queries against the database, allowing us to interact with the database and perform operations such as retrieving user information based on the username for authentication purposes.

// GET user by username
const getUserByUsername = async (
    user_name
) => {

    const result = await pool.query(
        `SELECT *
         FROM app_user
         WHERE user_name = $1`,
        [user_name]
    );

    return result.rows[0];
};

module.exports = {
    getUserByUsername
};