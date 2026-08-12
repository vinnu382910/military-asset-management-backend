export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized: Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access Denied: Insufficient authorization level.'
      });
    }
    next();
  };
};

export const enforceBaseScope = (req, res, next) => {
  if (req.user && req.user.role === 'BASE_COMMANDER') {
    const userBaseId = Number(req.user.baseId);

    // Force query context for GET operations
    req.query.baseId = userBaseId;

    // Validate body payload for POST/PUT mutations to prevent IDOR attacks
    if (req.body) {
      if (req.body.baseId && Number(req.body.baseId) !== userBaseId) {
        return res.status(403).json({
          message: `Access Denied: Base Commanders are restricted to their assigned base (#${userBaseId}).`
        });
      }
      if (req.body.sourceBaseId && Number(req.body.sourceBaseId) !== userBaseId) {
        return res.status(403).json({
          message: `Access Denied: Transfers must originate from your assigned base (#${userBaseId}).`
        });
      }
    }
  }
  next();
};
