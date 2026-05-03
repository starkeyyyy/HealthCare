const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
  let token;
  console.log(
    "[Auth Middleware] Headers:",
    req.headers.authorization
      ? `Bearer ${req.headers.authorization.split(" ")[1]?.slice(0, 15)}...`
      : "NONE",
  );

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log("[Auth Middleware] Token valid, user:", decoded.id);
      req.user = decoded;
      return next();
    } catch (error) {
      console.error(
        "[Auth Middleware] Token verification failed:",
        error.message,
      );
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  console.warn("[Auth Middleware] No token provided");
  return res.status(401).json({ message: "Not authorized, no token" });
};

module.exports = { protect };
