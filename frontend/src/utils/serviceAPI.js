import axios from "axios";
import { loginUrl } from "./adminSession";

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URI,
});


// Add Token Automatically
api.interceptors.request.use(
  (config) => {

    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  }
);

// The server answers 401 only when a login is missing or no longer valid, so
// on an admin screen go back to the login page instead of showing empty data.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { pathname } = window.location;
    if (
      error.response?.status === 401 &&
      pathname.startsWith("/admin/") &&
      !/^\/admin\/(login|forgot-password)/.test(pathname)
    ) {
      localStorage.removeItem("token");
      window.location.replace(loginUrl(window.location));
    }
    return Promise.reject(error);
  },
);

export default api;
