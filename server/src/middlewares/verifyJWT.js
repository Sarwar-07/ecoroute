// Placeholder middleware for verifying Better Auth Bearer JWT tokens.
export const verifyJWT = (req, res, next) => {
  return res.status(501).json({
    success: false,
    message: "verifyJWT middleware is not implemented yet.",
  });
};

export default verifyJWT;
