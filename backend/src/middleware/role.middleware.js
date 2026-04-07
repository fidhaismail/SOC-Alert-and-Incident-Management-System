//RBAC
module.exports = (requiredRoleOrRoles)=>{
    return (req,res,next)=>{
        const allowedRoles = Array.isArray(requiredRoleOrRoles)
            ? requiredRoleOrRoles
            : [requiredRoleOrRoles];

        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ message:"Access denied"});
        }

        next();
    };
};
