// RBAC
module.exports = (requiredRole) => {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: "Access denied" });
        }
        next();
    };
};
