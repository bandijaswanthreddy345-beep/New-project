const jwt = require("jsonwebtoken");
const PortalVisitor = require("../models/PortalVisitor");

function detectDeviceType(userAgent = "") {
  const ua = String(userAgent).toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return "Tablet";
  if (/mobi|android|iphone|ipod/.test(ua)) return "Mobile";
  return "Desktop";
}

exports.recordPortalView = async (req, res) => {
  try {
    const rawVisitorId = typeof req.body?.visitorId === "string" ? req.body.visitorId.trim() : "";
    const visitorId = rawVisitorId.slice(0, 80);
    if (!visitorId) {
      return res.status(400).json({ ok: false, message: "visitorId is required" });
    }

    const rawPath = typeof req.body?.path === "string" ? req.body.path.trim() : "/";
    const lastPath = (rawPath || "/").slice(0, 120);
    const deviceType = detectDeviceType(req.headers["user-agent"]);

    let userId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded && decoded.id) {
          userId = decoded.id;
        }
      } catch (_) {
        // Ignore invalid/expired token for anonymous portal view tracking
      }
    }

    const now = new Date();
    const updateSet = {
      lastViewedAt: now,
      lastPath,
      deviceType,
    };
    if (userId) {
      updateSet.userId = userId;
    }

    await PortalVisitor.findOneAndUpdate(
      { visitorId },
      {
        $inc: { viewCount: 1 },
        $set: updateSet,
        $setOnInsert: { firstViewedAt: now },
      },
      { upsert: true, new: true }
    );

    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ ok: false, message: "Failed to record portal view" });
  }
};
