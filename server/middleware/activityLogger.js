const logAdminActivity = require("../utils/logAdminActivity");

const activityLogger = (req, res, next) => {
  res.on("finish", () => {
    if (!req.admin) return;

    const writeMethods = ["POST", "PUT", "PATCH", "DELETE"];
    if (!writeMethods.includes(req.method)) return;

    const path = req.path || req.originalUrl.split("?")[0];
    const segments = path.split("/").filter(Boolean);

    const entityType =
      segments[0] === "api" ? segments[1] || null : segments[0] || null;

    const possibleId = req.params?.id;
    const entityId =
      possibleId && /^\d+$/.test(String(possibleId))
        ? Number(possibleId)
        : null;

    const action = `${req.method} ${path}`.slice(0, 180);

    void logAdminActivity(
      req.admin.id,
      action,
      entityType,
      entityId,
      {
        method: req.method,
        path,
        response_status: res.statusCode
      }
    );
  });

  next();
};

module.exports = activityLogger;