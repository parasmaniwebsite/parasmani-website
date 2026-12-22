/* The admin login lives in localStorage as a JWT that the server stops
   accepting after 7 days (or as soon as the password is changed). */
export const LOGIN_PATH = "/admin/login";

/** True while the saved login is present and not past its expiry date. */
export const hasLiveSession = () => {
  const token = localStorage.getItem("token");
  if (!token) return false;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return !exp || exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

/** Where to go after signing in; only pages inside the admin are allowed. */
export const nextAfterLogin = (search) => {
  const next = new URLSearchParams(search).get("next") || "";
  return /^\/admin\/(?!login|forgot-password)[a-z-]+(\?[\w=&-]*)?$/.test(next) ? next : "/admin/dashboard";
};

export const loginUrl = (location) => {
  const here = `${location.pathname}${location.search}`;
  return `${LOGIN_PATH}?expired=1&next=${encodeURIComponent(here)}`;
};
