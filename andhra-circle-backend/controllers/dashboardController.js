const User = require("../models/user");
const Note = require("../models/note");
const Paper = require("../models/paper");
const Syllabus = require("../models/syllabus");
const Notification = require("../models/Notification");
const LabProgram = require("../models/LabProgram");
const PortalVisitor = require("../models/PortalVisitor");

exports.getDashboardStats = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required." });
    }

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [
      users,
      notes,
      papers,
      syllabus,
      notifications,
      labPrograms,
      viewAgg,
      todayVisitors,
      recentVisitorsRaw,
      accounts,
    ] = await Promise.all([
      User.countDocuments(),
      Note.countDocuments(),
      Paper.countDocuments(),
      Syllabus.countDocuments(),
      Notification.countDocuments(),
      LabProgram.countDocuments(),
      PortalVisitor.aggregate([
        {
          $group: {
            _id: null,
            totalViews: { $sum: "$viewCount" },
            uniqueVisitors: { $sum: 1 },
            registeredViewers: {
              $sum: { $cond: [{ $ne: ["$userId", null] }, 1, 0] },
            },
          },
        },
      ]),
      PortalVisitor.countDocuments({ lastViewedAt: { $gte: since24h } }),
      PortalVisitor.find()
        .sort({ lastViewedAt: -1 })
        .limit(100)
        .populate("userId", "name email role createdAt")
        .lean(),
      User.find()
        .select("name email role createdAt updatedAt")
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
    ]);

    const aggStats = viewAgg[0] || {
      totalViews: 0,
      uniqueVisitors: 0,
      registeredViewers: 0,
    };

    const recentViewers = recentVisitorsRaw.map((v) => ({
      _id: v._id,
      visitorId: v.visitorId,
      viewCount: v.viewCount || 1,
      lastPath: v.lastPath || "/",
      deviceType: v.deviceType || "Desktop",
      firstViewedAt: v.firstViewedAt,
      lastViewedAt: v.lastViewedAt,
      account: v.userId
        ? {
            _id: v.userId._id,
            name: v.userId.name,
            email: v.userId.email,
            role: v.userId.role,
            createdAt: v.userId.createdAt,
          }
        : null,
    }));

    res.json({
      users,
      notes,
      papers,
      syllabus,
      notifications,
      labPrograms,
      portalViews: {
        totalViews: aggStats.totalViews || 0,
        uniqueVisitors: aggStats.uniqueVisitors || 0,
        registeredViewers: aggStats.registeredViewers || 0,
        todayVisitors: todayVisitors || 0,
      },
      recentViewers,
      accounts,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
