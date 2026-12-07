import { useEffect, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import API from "./api/api";
import { prefetchHomeResources } from "./utils/resourceCache";

// Home is loaded synchronously for fastest Initial Paint
import Home from "./pages/Home";

// Route Protection
import AdminRoute from "./components/AdminRoute";
import DevToolsGuard from "./components/DevToolsGuard";

// =========================
// Lazy-Loaded Routes
// =========================

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Notes = lazy(() => import("./pages/Notes"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const NoteDetails = lazy(() => import("./pages/NoteDetails"));
const StudentProfile = lazy(() => import("./pages/StudentProfile"));

const Notifications = lazy(() => import("./components/Notifications"));
const Calculator = lazy(() => import("./pages/Calculator"));
const UploadMaterials = lazy(() => import("./pages/UploadMaterials"));

const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));

const Dashboard = lazy(() => import("./pages/Dashboard"));
const UploadNote = lazy(() => import("./pages/UploadNote"));
const UploadPaper = lazy(() => import("./pages/UploadPaper"));
const UploadNotification = lazy(() => import("./pages/UploadNotification"));
const UploadSyllabus = lazy(() => import("./pages/UploadSyllabus"));
const UploadLabProgram = lazy(() => import("./pages/UploadLabProgram"));

const ManageResources = lazy(() => import("./pages/ManageResources"));
const ManageUsers = lazy(() => import("./pages/ManageUsers"));
const UserUploadedData = lazy(() => import("./pages/UserUploadedData"));

const EditNote = lazy(() => import("./pages/EditNote"));
const EditPaper = lazy(() => import("./pages/EditPaper"));
const EditSyllabus = lazy(() => import("./pages/EditSyllabus"));
const EditNotification = lazy(() => import("./pages/EditNotification"));
const EditLabProgram = lazy(() => import("./pages/EditLabProgram"));

const PdfViewer = lazy(() => import("./pages/PdfViewer"));

// Lightweight skeleton fallback that matches page layout and prevents blank screens/layout shifts
function PageSkeleton() {
  return (
    <div
      className="page-route-skeleton"
      style={{
        minHeight: "75vh",
        padding: "2.5rem 1.5rem",
        maxWidth: "1200px",
        margin: "0 auto",
      }}
    >
      <div
        style={{
          height: "36px",
          width: "220px",
          borderRadius: "10px",
          background: "rgba(255, 255, 255, 0.08)",
          marginBottom: "1.2rem",
        }}
      />
      <div
        style={{
          height: "18px",
          width: "340px",
          borderRadius: "6px",
          background: "rgba(255, 255, 255, 0.04)",
          marginBottom: "2.2rem",
        }}
      />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "1.25rem",
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            style={{
              height: "200px",
              borderRadius: "16px",
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.06)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

const DEFAULT_SEO = {
  title: "JNTU Circle — Academic Resource Hub",
  description:
    "JNTU Circle is a centralized academic platform for JNTUA & JNTUK students to access R23 notes, lab programs, syllabus, notifications, and SGPA/CGPA calculators.",
};

const ROUTE_SEO = {
  "/": DEFAULT_SEO,
  "/notes": {
    title: "JNTU R23 Notes — CSE, AIML, ECE, EEE, ME, CE | JNTU Circle",
    description:
      "Download unit-wise JNTUA R23 lecture notes and handwritten study materials for CSE, AIML, ECE, EEE, Mechanical, and Civil Engineering.",
  },
  "/lab-programs": {
    title: "JNTU Lab Programs & Manuals | JNTU Circle",
    description:
      "Access JNTUA R23 laboratory manuals, practical experiment code, and viva guides across all engineering branches.",
  },
  "/syllabus": {
    title: "JNTU R23 Syllabus & Course Structure | JNTU Circle",
    description:
      "Official JNTUA R23 B.Tech syllabus, subject codes, credits, and curriculum details for all semesters.",
  },
  "/papers": {
    title: "JNTU Question Papers | JNTU Circle",
    description:
      "Browse previous semester and mid-term examination question papers for JNTU engineering branches.",
  },
  "/notifications": {
    title: "JNTUA Exam Notifications & Circulars | JNTU Circle",
    description:
      "Latest JNTUA & JNTUK examination notifications, timetables, results, and academic circulars.",
  },
  "/cgpa-calculator": {
    title: "JNTU R23 CGPA Calculator | JNTU Circle",
    description:
      "Calculate your JNTU R23 B.Tech CGPA accurately across all semesters with branch-specific subject credits.",
  },
  "/sgpa-calculator": {
    title: "JNTU R23 SGPA Calculator | JNTU Circle",
    description:
      "Calculate your JNTU R23 semester SGPA instantly with official credit weights and grades.",
  },
  "/search": {
    title: "Search Notes, Labs & Syllabus | JNTU Circle",
    description:
      "Search JNTUA R23 notes, lab programs, syllabus, and notifications on JNTU Circle.",
  },
};

function getOrCreateVisitorId() {
  if (typeof localStorage === "undefined") return "ssr-visitor";
  let id = localStorage.getItem("jntu_visitor_id");
  if (!id) {
    id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem("jntu_visitor_id", id);
  }
  return id;
}

function RequireAuth({ children }) {
  const token = typeof localStorage !== "undefined" ? localStorage.getItem("token") : null;
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function App() {
  // Every page change starts at the top; otherwise a short page opened from
  // a long scrolled list shows up as a blank white screen.
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);

    const seo = ROUTE_SEO[pathname] || DEFAULT_SEO;
    document.title = seo.title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", seo.description);

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
      canonical.setAttribute("href", `https://jntucircle.com${cleanPath}`);
    }

    // Record portal visit (skip admin/dashboard routes)
    const recordVisit = () => {
      if (!pathname.startsWith("/dashboard") && !pathname.startsWith("/admin")) {
        API.post("/analytics/portal-view", {
          visitorId: getOrCreateVisitorId(),
          path: pathname || "/",
        }).catch(() => {});
      }
    };

    recordVisit();
    window.addEventListener("authChanged", recordVisit);
    return () => window.removeEventListener("authChanged", recordVisit);
  }, [pathname]);

  // Fast background prefetch of core resources & warm up backend
  useEffect(() => {
    prefetchHomeResources();
  }, []);

  return (
    <>
      <DevToolsGuard />
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          {/* =========================
              PUBLIC ROUTES
          ========================== */}

          {/* Home */}
          <Route path="/" element={<Home />} />

          {/* Login */}
          <Route path="/login" element={<Login />} />

          {/* Register & Signup */}
          <Route path="/register" element={<Register />} />
          <Route path="/signup" element={<Register />} />

          {/* Terms & Privacy */}
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />

          {/* =========================
              PDF VIEWER
          ========================== */}
          <Route path="/pdf/:fileName" element={<PdfViewer />} />

          {/* =========================
              NOTES
          ========================== */}
          <Route path="/notes" element={<Notes />} />
          <Route path="/notes/:id" element={<NoteDetails />} />

          {/* =========================
              STUDENT PROFILE
          ========================== */}
          <Route path="/profile" element={<RequireAuth><StudentProfile /></RequireAuth>} />
          <Route path="/student-profile" element={<RequireAuth><StudentProfile /></RequireAuth>} />

          {/* =========================
              QUESTION PAPERS
          ========================== */}
          <Route path="/papers" element={<Notes initialType="papers" />} />

          {/* =========================
              SYLLABUS
          ========================== */}
          <Route path="/syllabus" element={<Notes initialType="syllabus" />} />

          {/* =========================
              LAB PROGRAMS
          ========================== */}
          <Route path="/lab-programs" element={<Notes initialType="labs" />} />

          {/* =========================
              NOTIFICATIONS
          ========================== */}
          <Route path="/notifications" element={<Notifications />} />

          {/* =========================
              CALCULATOR (CGPA & SGPA)
          ========================== */}
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/cgpa-calculator" element={<Calculator />} />
          <Route path="/sgpa-calculator" element={<Calculator />} />

          {/* =========================
              REPORTS REDIRECT
          ========================== */}
          <Route path="/reports" element={<Navigate to="/" replace />} />
          <Route
            path="/academic-reports"
            element={<Navigate to="/" replace />}
          />

          {/* =========================
              UPLOAD MATERIALS
          ========================== */}
          <Route path="/upload-materials" element={<UploadMaterials />} />
          <Route path="/upload" element={<UploadMaterials />} />

          {/* =========================
              SEARCH RESULTS
          ========================== */}
          <Route path="/search" element={<SearchResults />} />

          {/* =========================
              PASSWORD ROUTES
          ========================== */}
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          {/* =========================
              ADMIN DASHBOARD
          ========================== */}
          <Route
            path="/dashboard"
            element={
              <AdminRoute>
                <Dashboard />
              </AdminRoute>
            }
          />

          {/* =========================
              ADMIN UPLOAD PAGES
          ========================== */}
          <Route
            path="/upload-note"
            element={
              <AdminRoute>
                <UploadNote />
              </AdminRoute>
            }
          />
          <Route
            path="/upload-paper"
            element={
              <AdminRoute>
                <UploadPaper />
              </AdminRoute>
            }
          />
          <Route
            path="/upload-notification"
            element={
              <AdminRoute>
                <UploadNotification />
              </AdminRoute>
            }
          />
          <Route
            path="/upload-syllabus"
            element={
              <AdminRoute>
                <UploadSyllabus />
              </AdminRoute>
            }
          />
          <Route
            path="/upload-lab-program"
            element={
              <AdminRoute>
                <UploadLabProgram />
              </AdminRoute>
            }
          />

          {/* =========================
              MANAGE RESOURCES & USERS
          ========================== */}
          <Route
            path="/manage-resources"
            element={
              <AdminRoute>
                <ManageResources />
              </AdminRoute>
            }
          />
          <Route
            path="/manage-users"
            element={
              <AdminRoute>
                <ManageUsers />
              </AdminRoute>
            }
          />
          <Route
            path="/user-uploaded-data"
            element={
              <AdminRoute>
                <UserUploadedData />
              </AdminRoute>
            }
          />

          {/* =========================
              EDIT PAGES
          ========================== */}
          <Route
            path="/edit-note/:id"
            element={
              <AdminRoute>
                <EditNote />
              </AdminRoute>
            }
          />
          <Route
            path="/edit-paper/:id"
            element={
              <AdminRoute>
                <EditPaper />
              </AdminRoute>
            }
          />
          <Route
            path="/edit-syllabus/:id"
            element={
              <AdminRoute>
                <EditSyllabus />
              </AdminRoute>
            }
          />
          <Route
            path="/edit-notification/:id"
            element={
              <AdminRoute>
                <EditNotification />
              </AdminRoute>
            }
          />
          <Route
            path="/edit-lab-program/:id"
            element={
              <AdminRoute>
                <EditLabProgram />
              </AdminRoute>
            }
          />
        </Routes>
      </Suspense>

      {/* Floating Email Action */}
      <a
        href="mailto:jntucircle@gmail.com"
        className="floating-email-btn"
        title="Email: jntucircle@gmail.com"
        aria-label="Email: jntucircle@gmail.com"
      >
        <span className="floating-email-pulse" aria-hidden="true" />
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="floating-email-icon"
        >
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
        <span className="floating-email-tooltip">
          Email: jntucircle@gmail.com
        </span>
      </a>

      {/* Floating Instagram Action */}
      <a
        href="https://www.instagram.com/jntu_circle/"
        target="_blank"
        rel="noopener noreferrer"
        className="floating-instagram-btn"
        title="Follow @JNTU_CIRCLE on Instagram"
        aria-label="Follow @JNTU_CIRCLE on Instagram"
      >
        <span className="floating-instagram-pulse" aria-hidden="true" />
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="floating-instagram-icon"
        >
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
        <span className="floating-instagram-tooltip">Follow @JNTU_CIRCLE</span>
      </a>

      {/* Floating WhatsApp Community Action */}
      <a
        href="https://chat.whatsapp.com/D6eyPwzgdcnHpE4Y9ZHvdz"
        target="_blank"
        rel="noopener noreferrer"
        className="floating-whatsapp-btn"
        title="Join JNTU Circle WhatsApp Community"
        aria-label="Join JNTU Circle WhatsApp Community"
      >
        <span className="floating-whatsapp-pulse" aria-hidden="true" />
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="floating-whatsapp-icon"
        >
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.63C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.59 20.16 12.05 20.16C10.66 20.16 9.3 19.8 8.1 19.11L7.74 18.9L4.62 19.72L5.45 16.68L5.22 16.31C4.46 15.09 4.06 13.52 4.06 11.91C4.06 7.37 7.75 3.67 12.05 3.67ZM8.79 7.37C8.61 7.37 8.32 7.44 8.08 7.7C7.84 7.96 7.15 8.6 7.15 9.92C7.15 11.23 8.11 12.5 8.24 12.68C8.38 12.85 10.12 15.55 12.79 16.7C13.43 16.97 13.92 17.13 14.31 17.26C14.95 17.46 15.53 17.43 15.99 17.36C16.51 17.29 17.58 16.71 17.8 16.09C18.02 15.46 18.02 14.93 17.96 14.82C17.89 14.71 17.72 14.65 17.45 14.51C17.19 14.38 15.88 13.74 15.64 13.65C15.4 13.56 15.22 13.52 15.05 13.78C14.87 14.05 14.37 14.65 14.21 14.82C14.06 15 13.9 15.02 13.64 14.89C13.38 14.76 12.54 14.48 11.53 13.59C10.75 12.89 10.22 12.02 10.07 11.76C9.92 11.5 10.05 11.36 10.18 11.23C10.3 11.11 10.45 10.92 10.58 10.77C10.71 10.62 10.76 10.51 10.84 10.33C10.93 10.16 10.89 10.01 10.82 9.88C10.76 9.75 10.23 8.44 10.01 7.92C9.8 7.4 9.58 7.48 9.42 7.47C9.27 7.46 9.09 7.37 8.79 7.37Z" />
        </svg>
        <span className="floating-whatsapp-tooltip">
          Join WhatsApp Community
        </span>
      </a>
    </>
  );
}

export default App;
