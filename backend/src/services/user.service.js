const bcrypt = require("bcrypt");

const userModel =
    require("../models/user.model");

const logModel =
    require("../models/log.model");
const createServiceError = require("../utils/serviceError");
const VALID_ROLES = ["Analyst", "Manager", "Administrator"];

// CREATE user
exports.createUser = async (
    data,
    adminId
) => {

    const {
        user_name,
        email,
        password,
        role
    } = data;

    if (!user_name || !email || !password || !role) {
        throw createServiceError(
            "user_name, email, password and role are required",
            400
        );
    }

    if (!VALID_ROLES.includes(role)) {
        throw createServiceError(
            "Invalid role",
            400
        );
    }

    // check existing email
    const existing =
        await userModel.getUserByEmail(
            email
        );

    if (existing) {

        throw new Error(
            "Email already exists"
        );
    }

    // hash password
    const hashedPassword =
        await bcrypt.hash(password, 10);

    // create user
    await userModel.createUser(
        user_name,
        email,
        hashedPassword,
        role
    );

    // logging
    await logModel.insertLog({
        incident_id: null,
        user_id: adminId,
        action_type: "CREATE_USER",
        description:
            "Admin created user"
    });

    return {
        message:
            "User created successfully"
    };
};

// GET users
exports.getUsers = async () => {

    return await userModel.getUsers();
};

// GET analysts
exports.getAnalysts = async () => {

    return await userModel.getAnalysts();
};

// DELETE user
exports.deleteUser = async (id) => {

    await userModel.deleteUser(id);

    return {
        message: "User deleted"
    };
};

// UPDATE user
exports.updateUser = async (
    id,
    data,
    adminId
) => {

    const {
        user_name,
        email,
        role
    } = data;

    const updatedUser =
        await userModel.updateUser(
            id,
            user_name,
            email,
            role
        );

    if (!updatedUser) {

        throw new Error(
            "User not found"
        );
    }

    // logging
    await logModel.insertLog({
        incident_id: null,
        user_id: adminId,
        action_type: "UPDATE_USER",
        description:
            "Admin updated user"
    });

    return {
        message:
            "User updated successfully",
        user: updatedUser
    };
};