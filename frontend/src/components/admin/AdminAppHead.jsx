import { useEffect } from "react";

/* Makes the admin installable as a phone app. React moves these into <head>.
   Mounted on admin routes only, so the public site is never offered as an app. */
const AdminAppHead = () => {
  /* iPhone takes the Home Screen icon from apple-touch-icon, not the manifest,
     so point the site's existing link at the app icon while in the admin. */
  useEffect(() => {
    const link = document.querySelector('link[rel="apple-touch-icon"]');
    if (!link) return undefined;
    const siteIcon = link.getAttribute("href");
    link.setAttribute("href", "/admin-icon-192.png?v=2");
    return () => link.setAttribute("href", siteIcon);
  }, []);

  return (
    <>
      {/* use-credentials: test copies sit behind the Vercel login. */}
      <link rel="manifest" href="/admin.webmanifest" crossOrigin="use-credentials" />
      <meta name="apple-mobile-web-app-title" content="WebApp" />
      <meta name="theme-color" content="#141C3A" />
    </>
  );
};

export default AdminAppHead;
