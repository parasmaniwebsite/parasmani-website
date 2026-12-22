import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { alertsState, sendTestAlert, turnAlertsOff, turnAlertsOn } from "../../utils/phoneAlerts";

const HELP = {
  install: "On iPhone, first add this app: open this page in Safari, tap Share, then Add to Home Screen. Open Parasmani from the Home Screen and come back here.",
  unsupported: "This browser cannot show alerts. Use Chrome on Android, or the Home Screen app on iPhone.",
  blocked: "Alerts are blocked for this app. Allow notifications for Parasmani in your phone settings, then reopen the app.",
  unavailable: "Alerts are not set up on the server yet.",
  off: "Get an alert on this phone when a new enquiry arrives, and a reminder at 9 am when follow-ups are due.",
  on: "On. New enquiries and follow-up reminders will show on this phone.",
};

const button = "h-[42px] rounded-full px-5 text-[14px] font-medium transition-all disabled:opacity-50";

const PhoneAlertsCard = () => {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let mounted = true;
    alertsState()
      .then((s) => mounted && setState(s))
      .catch(() => mounted && setNotice("Could not check alerts. Refresh to try again."));
    return () => {
      mounted = false;
    };
  }, []);

  const run = (action, nextState, done) => async () => {
    try {
      setBusy(true);
      setNotice("");
      await action();
      if (nextState) setState(nextState);
      setNotice(done);
    } catch (error) {
      setNotice(error.response?.data?.message || error.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-[28px] border border-[#ECECEC] bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-3">
        <BellRing size={20} className="shrink-0 text-[#C67D55]" />
        <h2 className="text-[17px] font-semibold text-[#141C3A]">Phone alerts</h2>
      </div>
      {state && <p className="mt-3 max-w-[640px] text-[15px] leading-[23px] text-[#6D7487]">{HELP[state]}</p>}

      <div className="mt-4 flex flex-wrap gap-3 empty:hidden">
        {state === "off" && (
          <button disabled={busy} onClick={run(turnAlertsOn, "on", "Alerts are on.")} className={`${button} bg-[#141C3A] text-white hover:bg-[#1E2B5C]`}>
            Turn on alerts
          </button>
        )}
        {state === "on" && (
          <>
            <button disabled={busy} onClick={run(sendTestAlert, null, "Test sent. It should arrive in a few seconds.")} className={`${button} bg-[#141C3A] text-white hover:bg-[#1E2B5C]`}>
              Send test alert
            </button>
            <button disabled={busy} onClick={run(turnAlertsOff, "off", "Alerts are off on this phone.")} className={`${button} border border-[#E4E4E4] bg-white text-[#141C3A] hover:bg-[#F5F5F5]`}>
              Turn off
            </button>
          </>
        )}
      </div>
      <p role="status" className="mt-3 text-[14px] font-medium text-[#141C3A] empty:hidden">{notice}</p>
    </section>
  );
};

export default PhoneAlertsCard;
