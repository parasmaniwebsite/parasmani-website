import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "../../utils/serviceAPI";
import { nextAfterLogin } from "../../utils/adminSession";

const CODE_LENGTH = 6;

const inputClass =
  "h-[58px] w-full rounded-2xl border border-[#E4E4E4] px-5 outline-none focus:border-[#C67D55]";
const buttonClass =
  "h-[58px] rounded-full bg-[#141C3A] text-white text-[15px] hover:bg-[#1E2B5C] transition-all disabled:opacity-60";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  // Set after a correct password; sent back together with the emailed code.
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // When a new code may be asked for, and the seconds left until then.
  const [resendAt, setResendAt] = useState(0);
  const [resendIn, setResendIn] = useState(0);
  const codeRef = useRef(null);

  useEffect(() => {
    if (challenge) codeRef.current?.focus();
  }, [challenge]);

  // Counts from the clock, so it stays right after a trip to the mail app.
  useEffect(() => {
    const tick = () => setResendIn(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    tick();
    if (resendAt <= Date.now()) return;
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  const openAdmin = (token) => {
    localStorage.setItem("token", token);
    window.location.href = nextAfterLogin(window.location.search);
  };

  const sendPassword = async (isResend) => {
    setError("");
    setNotice("");
    try {
      setLoading(true);
      const { data } = await api.post("/api/auth/login", { email, password });
      // A server without the code step answers with the session straight away.
      if (data.token) return openAdmin(data.token);

      setChallenge(data.challenge);
      setCode("");
      setResendAt(Date.now() + (data.resendInSeconds ?? 60) * 1000);
      if (isResend) {
        setNotice("We sent you a new code. Older codes no longer work.");
        codeRef.current?.focus();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const sendCode = async (value) => {
    setError("");
    setNotice("");
    if (value.length !== CODE_LENGTH) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    try {
      setLoading(true);
      const { data } = await api.post("/api/auth/login/verify", { challenge, code: value });
      openAdmin(data.token);
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
      if (err.response) setCode("");
      codeRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  const backToPassword = () => {
    setChallenge(null);
    setPassword("");
    setCode("");
    setError("");
    setNotice("");
  };

  return (
    <div className="min-h-screen bg-[#F6F6F6] flex items-center justify-center px-4">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-10 shadow-[0_10px_40px_rgba(20,28,58,0.08)] border border-[#ECECEC]">
        <h1 className="h1 leading-none text-[#141C3A]">
          {challenge ? "Check your email" : "Admin Login"}
        </h1>

        <p className="mt-4 text-[#6D7487] text-[15px] leading-[24px]">
          {challenge ? (
            <>
              We sent a 6-digit code to{" "}
              <span className="font-semibold text-[#141C3A] wrap-anywhere">{email.trim()}</span>. It works for 10 minutes.
              If you can't see it, check Spam.
            </>
          ) : new URLSearchParams(window.location.search).has("expired") ? (
            "Please log in again to continue."
          ) : (
            "Login to manage blogs and contact enquiries."
          )}
        </p>

        {notice && (
          <div role="status" className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-[14px] leading-[21px] text-[#2563EB]">
            {notice}
          </div>
        )}

        {error && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[14px] leading-[21px] text-red-700">
            {error}
          </div>
        )}

        {challenge ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendCode(code);
            }}
            className="mt-8 flex flex-col gap-5"
          >
            <input
              ref={codeRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="6-digit code"
              placeholder="6-digit code"
              value={code}
              readOnly={loading}
              // Keep digits only, so a code pasted with spaces still fits.
              onChange={(e) => {
                const next = e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
                setCode(next);
                if (next.length === CODE_LENGTH && code.length < CODE_LENGTH) sendCode(next);
              }}
              className={`${inputClass} text-center text-[22px] font-semibold tracking-[6px] placeholder:text-[16px] placeholder:font-normal placeholder:tracking-normal`}
            />

            <button disabled={loading} className={buttonClass}>
              {loading ? "Please wait..." : "Login"}
            </button>

            <div className="flex items-center justify-between text-[14px]">
              <button
                type="button"
                onClick={backToPassword}
                className="flex items-center gap-1.5 font-medium text-[#6D7487] transition-colors hover:text-[#141C3A]"
              >
                <ArrowLeft size={15} /> Back
              </button>

              <button
                type="button"
                disabled={resendIn > 0 || loading}
                onClick={() => sendPassword(true)}
                className="font-semibold text-[#C67D55] transition-colors hover:text-[#a96537] disabled:cursor-not-allowed disabled:text-[#8A8FA3]"
              >
                {resendIn > 0 ? `New code in ${resendIn}s` : "Send a new code"}
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPassword(false);
            }}
            className="mt-10 flex flex-col gap-5"
          >
            <input
              type="email"
              placeholder="Email Address"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />

            <input
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />

            <div className="-mt-1 flex justify-end">
              <Link
                to="/admin/forgot-password"
                className="text-[14px] font-medium text-[#C67D55] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button disabled={loading} className={buttonClass}>
              {loading ? "Please wait..." : "Login"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminLogin;
