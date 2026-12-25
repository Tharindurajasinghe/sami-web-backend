// middleware/optionalAuth.js
// Attaches req.user when a valid Bearer token is sent, but NEVER blocks the request.
// Used for endpoints that guests (not logged in) are allowed to call.
const jwt = require('jsonwebtoken');

module.exports = function optionalAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    req.user = null;                       // guest
    return next();
  }
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    req.user = {
      id:       decoded.id,
      phone:    decoded.phone,
      isAdmin:  decoded.isAdmin,
      fullName: decoded.fullName || '',
    };
  } catch {
    req.user = null;                       // invalid / expired token → treat as guest
  }
  next();
};