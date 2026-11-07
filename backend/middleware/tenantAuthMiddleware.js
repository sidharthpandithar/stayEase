import jwt from "jsonwebtoken";

const tenantAuthMiddleware = (req, res, next) => {
  try {
    // 1. Get authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication token required",
      });
    }

    // 2. Extract token
    const token = authHeader.split(" ")[1];

    // 3. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Check user role
    if (decoded.role !== "tenant") {
      return res.status(403).json({
        message: "Access denied. Tenant access only.",
      });
    }

    // 5. Attach tenant ID
    req.tenantId = decoded.id;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

export default tenantAuthMiddleware;
