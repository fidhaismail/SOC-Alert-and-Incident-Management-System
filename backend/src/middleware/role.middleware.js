// RBAC
module.exports = (requiredRoles, options = {}) => {
  const allowedRoles = Array.isArray(requiredRoles)
    ? requiredRoles
    : [requiredRoles];
  const deniedMessageResolver = options.deniedMessage;

  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const message = typeof deniedMessageResolver === "function"
        ? deniedMessageResolver(req)
        : deniedMessageResolver;
      return res.status(403).json({ message: message || "Access denied" });
    }
    next();
  };
};
