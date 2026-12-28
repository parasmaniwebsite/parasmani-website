import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import WhatsAppFloat from "./components/WhatsAppFloat.jsx";
import CopperLoader from "./components/CopperLoader.jsx";
import PageLoader from "./components/PageLoader.jsx";

import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { PAGES, notFoundElement } from "./pages.jsx";

// Admin Pages
// Admin screens load on demand, so public visitors never download them and the
// admin doesn't wait for the public site's code.
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin.jsx"));
const AdminForgotPassword = lazy(() => import("./pages/admin/AdminForgotPassword.jsx"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard.jsx"));
const Blogs = lazy(() => import("./pages/admin/Blogs.jsx"));
const AdminContact = lazy(() => import("./pages/admin/AdminContact.jsx"));
const SiteContent = lazy(() => import("./pages/admin/SiteContent.jsx"));

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminAppHead from "./components/admin/AdminAppHead.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import PageMeta from "./components/PageMeta.jsx";
// import HVACSolutions from "./components/HVACsolutions.jsx";

const App = () => {
  const location = useLocation();

  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <div>
      <ScrollToTop />
      <PageMeta />
      {isAdminRoute && <AdminAppHead />}
      {/* Hide Navbar/Footer in Admin */}
      {!isAdminRoute && <Navbar />}
      {!isAdminRoute && <PageLoader />}

      <Suspense fallback={isAdminRoute ? null : <CopperLoader className="min-h-[80vh]" />}>
      <Routes>
        {/* Public pages: see pages.jsx */}
        {PAGES.map(({ path, element }) => (
          <Route key={path} path={path} element={element} />
        ))}

        {/* Bare /admin. Without this it fell through to the catch-all, so the
            404 page rendered with the admin chrome rules applied (no navbar,
            no footer) — a soft 404 at 200 that looked broken rather than
            missing. It is also the URL a person guesses to reach the CMS. */}
        <Route path="/admin" element={<Navigate to="/admin/login" replace />} />

        {/* Admin Login */}
        <Route path="/admin/login" element={<AdminLogin />} />

        <Route
          path="/admin/forgot-password"
          element={<AdminForgotPassword />}
        />

        {/* Protected Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/blogs"
          element={
            <ProtectedRoute>
              <Blogs />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/enquiries"
          element={
            <ProtectedRoute>
              <AdminContact />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/site-content"
          element={
            <ProtectedRoute>
              <SiteContent />
            </ProtectedRoute>
          }
        />

        {/* The route was previously misspelled "enguiries" — keep anyone's
            existing bookmark working instead of dropping them on a blank page. */}
        <Route
          path="/admin/enguiries"
          element={<Navigate to="/admin/enquiries" replace />}
        />

        {/* Catch-all. Must stay last — anything below it is unreachable. */}
        <Route path="*" element={notFoundElement} />
      </Routes>
      </Suspense>

      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <WhatsAppFloat />}
    </div>
  );
};

export default App;
