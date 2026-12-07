
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api/api";
import { logoutStudentProfile } from "../data/studentData";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    users: 0,
    notes: 0,
    papers: 0,
    syllabus: 0,
    notifications: 0,
    labPrograms: 0,
    portalViews: {
      totalViews: 0,
      uniqueVisitors: 0,
      registeredViewers: 0,
      todayVisitors: 0,
    },
    recentViewers: [],
    accounts: [],
  });
  const [viewerTab, setViewerTab] = useState("viewers");
  const [viewerSearch, setViewerSearch] = useState("");
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    fetchStats();

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchStats({ silent: true });
      }
    }, 15000);

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        fetchStats({ silent: true });
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, []);

  const fetchStats = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoadingStats(true);
      }
      const res = await API.get("/dashboard/stats");

      setStats({
        users: res.data.users || 0,
        notes: res.data.notes || 0,
        papers: res.data.papers || 0,
        syllabus: res.data.syllabus || 0,
        notifications: res.data.notifications || 0,
        labPrograms: res.data.labPrograms || 0,
        portalViews: res.data.portalViews || {
          totalViews: 0,
          uniqueVisitors: 0,
          registeredViewers: 0,
          todayVisitors: 0,
        },
        recentViewers: Array.isArray(res.data.recentViewers) ? res.data.recentViewers : [],
        accounts: Array.isArray(res.data.accounts) ? res.data.accounts : [],
      });
    } catch (err) {
      console.log("Dashboard Stats Error:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  const formatDateTime = (iso) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  const searchQ = viewerSearch.trim().toLowerCase();
  const filteredViewers = stats.recentViewers.filter((v) => {
    if (!searchQ) return true;
    const name = v.account?.name || "guest visitor";
    const email = v.account?.email || "";
    const path = v.lastPath || "";
    return (
      name.toLowerCase().includes(searchQ) ||
      email.toLowerCase().includes(searchQ) ||
      path.toLowerCase().includes(searchQ) ||
      (v.deviceType || "").toLowerCase().includes(searchQ)
    );
  });

  const filteredAccounts = stats.accounts.filter((u) => {
    if (!searchQ) return true;
    return (
      (u.name || "").toLowerCase().includes(searchQ) ||
      (u.email || "").toLowerCase().includes(searchQ) ||
      (u.role || "").toLowerCase().includes(searchQ)
    );
  });

  const handleLogout = () => {
    logoutStudentProfile();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("authChanged"));
    }
    navigate("/login");
  };

  return (
    <div className="dashboard-page">

      {/* =========================
          DASHBOARD HEADER
      ========================== */}

      <div className="dashboard-header">

        <div>
          <h1>Admin Dashboard</h1>
          <p>Manage JNTU Circle resources and users.</p>
        </div>

        <button
          onClick={handleLogout}
          className="dashboard-logout-button"
        >
          🚪 Logout
        </button>

      </div>

      {/* =========================
          STATISTICS
      ========================== */}

      <section className="dashboard-section">

        <h2>Statistics</h2>

        <div className="dashboard-stats-grid">

          {/* Users */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              👥
            </div>

            <div>
              <h3>{stats.users}</h3>
              <p>Total Users</p>
            </div>
          </div>

          {/* Notes */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              📝
            </div>

            <div>
              <h3>{stats.notes}</h3>
              <p>Notes</p>
            </div>
          </div>

          {/* Question Papers */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              📚
            </div>

            <div>
              <h3>{stats.papers}</h3>
              <p>Question Papers</p>
            </div>
          </div>

          {/* Syllabus */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              📖
            </div>

            <div>
              <h3>{stats.syllabus}</h3>
              <p>Syllabus</p>
            </div>
          </div>

          {/* Notifications */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              🔔
            </div>

            <div>
              <h3>{stats.notifications}</h3>
              <p>Notifications</p>
            </div>
          </div>

          {/* Lab Programs */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              💻
            </div>

            <div>
              <h3>{stats.labPrograms}</h3>
              <p>Lab Programs</p>
            </div>
          </div>

          {/* Total Portal Views */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              👁️
            </div>

            <div>
              <h3>{stats.portalViews.totalViews}</h3>
              <p>Total Portal Views</p>
            </div>
          </div>

          {/* Unique Visitors */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              🌐
            </div>

            <div>
              <h3>{stats.portalViews.uniqueVisitors}</h3>
              <p>Unique Portal Visitors</p>
            </div>
          </div>

          {/* Active Last 24h */}

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-icon">
              ⚡
            </div>

            <div>
              <h3>{stats.portalViews.todayVisitors}</h3>
              <p>Active Visitors (24h)</p>
            </div>
          </div>

        </div>

      </section>

      {/* =========================
          PORTAL VIEWERS & USER ACCOUNTS
      ========================== */}

      <section className="dashboard-section">

        <div className="dashboard-viewers-header">
          <div>
            <h2>Portal Viewers &amp; User Accounts</h2>
            <p className="dashboard-viewers-sub">
              {stats.portalViews.uniqueVisitors} unique visitors ({stats.portalViews.registeredViewers} logged-in accounts) • {stats.users} registered accounts
            </p>
          </div>
          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={fetchStats}
            disabled={loadingStats}
          >
            {loadingStats ? "Refreshing..." : "🔄 Refresh"}
          </button>
        </div>

        <div className="dashboard-viewers-controls">
          <div className="dashboard-viewers-tabs">
            <button
              type="button"
              className={`dashboard-tab-btn ${viewerTab === "viewers" ? "active" : ""}`}
              onClick={() => setViewerTab("viewers")}
            >
              Portal Viewers ({stats.recentViewers.length})
            </button>
            <button
              type="button"
              className={`dashboard-tab-btn ${viewerTab === "accounts" ? "active" : ""}`}
              onClick={() => setViewerTab("accounts")}
            >
              User Accounts ({stats.accounts.length})
            </button>
          </div>

          <input
            type="text"
            className="dashboard-viewer-search"
            placeholder="Search by name, email, role, or page..."
            value={viewerSearch}
            onChange={(e) => setViewerSearch(e.target.value)}
          />
        </div>

        <div className="dashboard-table-wrap">
          {viewerTab === "viewers" ? (
            filteredViewers.length === 0 ? (
              <div className="dashboard-empty-state">
                {loadingStats ? "Loading portal visitors..." : "No portal visitors recorded yet."}
              </div>
            ) : (
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>User / Visitor</th>
                    <th>Account Email</th>
                    <th>Role / Type</th>
                    <th>Views</th>
                    <th>Last Page</th>
                    <th>Device</th>
                    <th>Last Active</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredViewers.map((v) => (
                    <tr key={v._id || v.visitorId}>
                      <td className="dashboard-cell-strong">
                        {v.account ? v.account.name : `Guest (${String(v.visitorId).slice(0, 8)})`}
                      </td>
                      <td>{v.account ? v.account.email : "Not signed in"}</td>
                      <td>
                        <span className={`dashboard-role-badge ${v.account ? v.account.role : "guest"}`}>
                          {v.account ? v.account.role : "guest"}
                        </span>
                      </td>
                      <td>{v.viewCount}</td>
                      <td className="dashboard-cell-mono">{v.lastPath || "/"}</td>
                      <td>{v.deviceType || "Desktop"}</td>
                      <td>{formatDateTime(v.lastViewedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : filteredAccounts.length === 0 ? (
            <div className="dashboard-empty-state">
              {loadingStats ? "Loading user accounts..." : "No matching user accounts found."}
            </div>
          ) : (
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined On</th>
                </tr>
              </thead>
              <tbody>
                {filteredAccounts.map((u) => (
                  <tr key={u._id}>
                    <td className="dashboard-cell-strong">{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`dashboard-role-badge ${u.role}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{formatDateTime(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </section>

      {/* =========================
          ADMIN OPTIONS
      ========================== */}

      <section className="dashboard-section">

        <h2>Admin Options</h2>

        <div className="dashboard-options-grid">

          {/* Upload Note */}

          <Link
            to="/upload-note"
            className="dashboard-option-card"
          >
            <span>📝</span>

            <div>
              <h3>Upload Notes</h3>
              <p>Add new study notes.</p>
            </div>
          </Link>

          {/* Upload Question Paper */}

          <Link
            to="/upload-paper"
            className="dashboard-option-card"
          >
            <span>📄</span>

            <div>
              <h3>Upload Question Papers</h3>
              <p>Add previous examination papers.</p>
            </div>
          </Link>

          {/* Upload Syllabus */}

          <Link
            to="/upload-syllabus"
            className="dashboard-option-card"
          >
            <span>📚</span>

            <div>
              <h3>Upload Syllabus</h3>
              <p>Add syllabus information.</p>
            </div>
          </Link>

          {/* Upload Notifications */}

          <Link
            to="/upload-notification"
            className="dashboard-option-card"
          >
            <span>🔔</span>

            <div>
              <h3>Upload Notifications</h3>
              <p>Add important announcements.</p>
            </div>
          </Link>

          {/* Upload Lab Programs */}

          <Link
            to="/upload-lab-program"
            className="dashboard-option-card"
          >
            <span>💻</span>

            <div>
              <h3>Upload Lab Programs</h3>
              <p>Add laboratory programs.</p>
            </div>
          </Link>

          {/* Manage Resources */}

          <Link
            to="/manage-resources"
            className="dashboard-option-card"
          >
            <span>⚙️</span>

            <div>
              <h3>Manage Resources</h3>
              <p>Edit or delete resources.</p>
            </div>
          </Link>

          {/* Manage Users */}

          <Link
            to="/manage-users"
            className="dashboard-option-card"
          >
            <span>👥</span>

            <div>
              <h3>Manage Users</h3>
              <p>View and manage registered users.</p>
            </div>
          </Link>

          <Link
            to="/user-uploaded-data"
            className="dashboard-option-card"
          >
            <span>📥</span>
            <div>
              <h3>User Uploaded Data</h3>
              <p>Review materials submitted by students.</p>
            </div>
          </Link>

        </div>

      </section>

      {/* =========================
          BACK TO HOME
      ========================== */}

      <div className="dashboard-home-button">

        <button
          onClick={() => navigate("/")}
        >
          ← Back to Home
        </button>

      </div>

    </div>
  );
}

export default Dashboard;
