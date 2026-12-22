import { Navigate, useLocation } from "react-router-dom";
import { hasLiveSession, LOGIN_PATH, loginUrl } from "../utils/adminSession";

const ProtectedRoute = ({ children }) => {
  const location = useLocation();

  if (!hasLiveSession()) {
    const expired = Boolean(localStorage.getItem("token"));
    // An alert can open one enquiry; keep that address through the login.
    return <Navigate to={expired || location.search ? loginUrl(location) : LOGIN_PATH} replace />;
  }

  return children;
};

export default ProtectedRoute;
