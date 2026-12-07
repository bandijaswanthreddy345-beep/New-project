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

    const liveViewers = recentVisitorsRaw.map((v) => ({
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

    // Include existing registered users who visited before PortalVisitor tracking was added
    const trackedUserIds = await PortalVisitor.distinct("userId", {
      userId: { $ne: null },
    });
    const trackedSet = new Set(trackedUserIds.map((id) => String(id)));

    const historicalAccountViewers = accounts
      .filter((u) => !trackedSet.has(String(u._id)))
      .map((u) => ({
        _id: `hist_${u._id}`,
        visitorId: `account_${u._id}`,
        viewCount: 1,
        lastPath: "/",
        deviceType: "Account History",
        firstViewedAt: u.createdAt,
        lastViewedAt: u.updatedAt || u.createdAt,
        account: {
          _id: u._id,
          name: u.name,
          email: u.email,
          role: u.role,
          createdAt: u.createdAt,
        },
      }));

    const recentViewers = [...liveViewers, ...historicalAccountViewers]
      .sort((a, b) => new Date(b.lastViewedAt || 0) - new Date(a.lastViewedAt || 0))
      .slice(0, 100);

    const historicalCount = Math.max(0, users - trackedSet.size);

    res.json({
      users,
      notes,
      papers,
      syllabus,
      notifications,
      labPrograms,
      portalViews: {
        totalViews: (aggStats.totalViews || 0) + historicalCount,
        uniqueVisitors: (aggStats.uniqueVisitors || 0) + historicalCount,
        registeredViewers: (aggStats.registeredViewers || 0) + historicalCount,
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
