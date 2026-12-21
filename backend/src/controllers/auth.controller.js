const authService =
    require("../services/auth.service");// this meanse that we are importing the authService module from the services directory. This module contains the business logic for authentication, such as verifying user credentials and generating JWT tokens.

// LOGIN
exports.login = async (//this is the login controller function that will handle the login requests. It takes in the request, response, and next function as parameters. The function extracts the user_name and password from the request body, then calls the authService.login function to perform the login logic. If the login is successful, it returns the result as a JSON response. If there are any errors during the login process, it handles them accordingly and sends appropriate HTTP status codes and messages back to the client.
    req,
    res,
    next
) => {

    const {
        user_name,
        password
    } = req.body;

    try {

        const result =
            await authService.login(
                user_name,
                password
            );

        res.json(result);

    } catch (err) {

        if (
            err.message ===
            "User not found"
        ) {

            return res.status(404).json({
                message: err.message
            });
        }

        if (
            err.message ===
            "Invalid password"
        ) {

            return res.status(401).json({
                message: err.message
            });
        }

        if (
            err.message ===
            "JWT secret is not configured"
        ) {

            return res.status(500).json({
                message: err.message
            });
        }

        if (err.statusCode) {
            return res.status(err.statusCode).json({
                message: err.message
            });
        }

        next(err);
    }
};