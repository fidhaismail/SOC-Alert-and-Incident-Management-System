//RBAC// RBAC

module.exports = (requiredRoles) => {//

    return (req, res, next) => {

        // convert single role to array
        if (!Array.isArray(requiredRoles)) {
            requiredRoles = [requiredRoles];
        }

        // role check
        if (
            !requiredRoles.includes(
                req.user.role
            )
        ) {

            return res.status(403).json({
                message: "Access denied"
            });
        }

        next();
    };
};