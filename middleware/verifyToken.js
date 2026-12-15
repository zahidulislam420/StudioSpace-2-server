const jwt = require("jsonwebtoken");

// Use this middleware on every mutating studio and booking route
// (POST, PUT, PATCH, and DELETE) added in later stages.
const verifyToken = (req, res, next) => {
  const token = req.cookies && req.cookies.studio_token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: please log in",
    });
  }

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: please log in",
    });
  }

  if (!payload || typeof payload !== "object") {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: please log in",
    });
  }

  req.user = {
    id: payload.id,
    email: payload.email,
    name: payload.name,
  };

  return next();
};

module.exports = verifyToken;
