import verifyJWT from "./verifyJWT.js";

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: insufficient role permissions",
      });
    }

    return next();
  };
};

// Protects ?all=true catalog queries so only admins can view inactive records.
export const requireAdminIfAll = (req, res, next) => {
  if (req.query.all !== "true") {
    return next();
  }

  return verifyJWT(req, res, (err) => {
    if (err) return next(err);
    return authorizeRoles("admin")(req, res, next);
  });
};

export default authorizeRoles;
