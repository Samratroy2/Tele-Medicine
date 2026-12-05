
const jwt = require("jsonwebtoken");
const User = require("../models/User");

require("dotenv").config();

// ================== AUTHENTICATION ==================

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Read token from HttpOnly cookie first.
    // Bearer token is retained for backward compatibility.
    const cookieToken = req.cookies?.token;

    const bearerToken =
      authHeader?.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    const token = cookieToken || bearerToken;

    // Safe authentication diagnostics.
    // Never log actual cookie or JWT values.
    console.log("AUTH DEBUG:", {
      method: req.method,
      path: req.originalUrl,
      origin: req.headers.origin || null,
      hasCookies: Boolean(req.headers.cookie),
      hasTokenCookie: Boolean(cookieToken),
      hasAuthorization: Boolean(authHeader),
      hasBearerToken: Boolean(bearerToken),
    });

    // Reject requests without authentication.
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    // Verify JWT configuration.
    if (!process.env.JWT_SECRET) {
      console.error("AUTH ERROR: JWT_SECRET is missing.");

      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    // Verify JWT.
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (!decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Find authenticated user in MongoDB.
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication.",
      });
    }

    // Block pending or rejected doctor/pharmacist accounts.
    if (
      ["doctor", "pharmacist"].includes(user.role) &&
      user.status &&
      user.status !== "approved"
    ) {
      return res.status(403).json({
        success: false,
        status: user.status,
        message:
          user.status === "pending"
            ? "Your account is awaiting admin approval."
            : "Your account has not been approved.",
      });
    }

    // Attach authenticated user to request.
    req.user = user;

    next();

  } catch (err) {
    console.error("AUTH ERROR:", err.message);

    return res.status(401).json({
      success: false,
      message: "Unauthorized. Please log in again.",
    });
  }
};

// ================== ROLE AUTHORIZATION ==================

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (
      !req.user ||
      !allowedRoles.includes(req.user.role)
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    next();
  };
};

// ================== EXPORTS ==================

module.exports = {
  auth,
  requireRole,
};
