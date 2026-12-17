/**
 * Restricts access to Super Admins listed in process.env.ADMIN_SUZHI_IDS.
 * Denies access by default if ADMIN_SUZHI_IDS is unset or empty.
 */
function requireSuperAdmin(req, res, next) {
  const rawAllowlist = process.env.ADMIN_SUZHI_IDS || "";
  const allowlist = rawAllowlist
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const suzhiId = req.user && req.user.suzhiId;
  if (!suzhiId || allowlist.length === 0 || !allowlist.includes(suzhiId)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Super Admin access required",
      errorCode: "FORBIDDEN_SUPER_ADMIN",
    });
  }

  return next();
}

module.exports = { requireSuperAdmin };
