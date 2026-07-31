const bcrypt = require("bcrypt");//this line imports the bcrypt library, which is used for hashing and comparing passwords securely. It allows us to hash user passwords before storing them in the database and to compare hashed passwords during the login process.

const jwt = require("jsonwebtoken");//this line imports the jsonwebtoken library, which is used for creating and verifying JSON Web Tokens (JWTs). JWTs are a compact and secure way to transmit information between parties, often used for authentication and authorization purposes. In this code, we will use JWTs to generate tokens for authenticated users, which can be used to access protected routes in the application.

const authModel =
    require("../models/auth.model");// this line imports the authModel module from the models directory. This module contains the database queries related to authentication, such as fetching user details based on the username. The authModel will be used in the authService to interact with the database and perform operations like retrieving user information for login purposes.

// LOGIN
exports.login = async (
    user_name,
    password
) => {

    // get user
    const user =
        await authModel.getUserByUsername(// this line calls the getUserByUsername function from the authModel, passing in the user_name as an argument. This function will query the database to find a user with the specified username and return the user details if found. If no user is found with that username, it will return null or undefined, which we will handle in the next step.
            user_name
        );

    if (!user) {

        throw new Error(
            "User not found"
        );
    }

    // password check
    const isMatch =
        await bcrypt.compare(// this line uses the bcrypt library to compare the provided password with the hashed password stored in the database for the user. The compare function takes in the plain text password and the hashed password, and returns a boolean value indicating whether they match or not. If the passwords do not match, we will throw an error indicating that the password is invalid.
            password,
            user.password
        );

    if (!isMatch) {

        throw new Error(
            "Invalid password"
        );
    }

    // jwt config
    const jwtSecret =
        process.env.JWT_SECRET;

    if (!jwtSecret) {// this line checks if the JWT secret is configured in the environment variables. The JWT secret is a key used to sign and verify JWT tokens. If the JWT secret is not configured, it means that we cannot generate or verify tokens securely, so we throw an error indicating that the JWT secret is not configured.

        throw new Error(
            "JWT secret is not configured"
        );
    }

    // token creation
    const token = jwt.sign(//
        {
            user_id: user.user_id,
            role: user.role
        },
        jwtSecret,
        {
            expiresIn: "1h"
        }
    );

    return { token };
};