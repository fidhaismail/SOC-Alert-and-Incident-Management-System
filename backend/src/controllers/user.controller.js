const userService =
    require("../services/user.service");

// CREATE user
exports.createUser = async (
    req,
    res,
    next
) => {

    try {

        const result =
            await userService.createUser(
                req.body,
                req.user.user_id
            );

        res.json(result);

    } catch (err) {

        if (
            err.message ===
            "Email already exists"
        ) {

            return res.status(400).json({
                message: err.message
            });
        }

        next(err);
    }
};

// GET users
exports.getUsers = async (
    req,
    res,
    next
) => {

    try {

        const users =
            await userService.getUsers();

        res.json(users);

    } catch (err) {

        next(err);
    }
};

// GET analysts
exports.getAnalysts = async (
    req,
    res,
    next
) => {

    try {

        const analysts =
            await userService.getAnalysts();

        res.json(analysts);

    } catch (err) {

        next(err);
    }
};

// DELETE user
exports.deleteUser = async (
    req,
    res,
    next
) => {

    try {

        const result =
            await userService.deleteUser(
                req.params.id
            );

        res.json(result);

    } catch (err) {

        next(err);
    }
};

// UPDATE user
exports.updateUser = async (
    req,
    res,
    next
) => {

    try {

        const result =
            await userService.updateUser(
                req.params.id,
                req.body,
                req.user.user_id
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

        next(err);
    }
};