// Placeholder middleware for role-based access control ("customer", "operator", "admin").
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    void allowedRoles;
    return res.status(501).json({
      success: false,
      message: "authorizeRoles middleware is not implemented yet.",
    });
  };
};

export default authorizeRoles;
