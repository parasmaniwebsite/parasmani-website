/* Makes the admin installable as a phone app. React moves these into <head>.
   Mounted on admin routes only, so the public site is never offered as an app. */
const AdminAppHead = () => (
  <>
    {/* use-credentials: test copies sit behind the Vercel login. */}
    <link rel="manifest" href="/admin.webmanifest" crossOrigin="use-credentials" />
    <meta name="apple-mobile-web-app-title" content="Parasmani" />
    <meta name="theme-color" content="#141C3A" />
  </>
);

export default AdminAppHead;
