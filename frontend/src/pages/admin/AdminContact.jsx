import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import ContactTable from "../../components/admin/ContactTable.jsx";
import api from "../../utils/serviceAPI";
import {
  RefreshCw,
  Download,
  Users,
  Mail,
  PhoneCall,
  CheckCircle,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const PAGE_SIZE = 50;
// The backend's own cap; enough to export every lead in one go.
const EXPORT_LIMIT = 5000;

/* Tabs map onto the API: "spam" is its own tab, the rest are statuses. */
const TABS = [
  { key: "all", label: "All" },
  { key: "New", label: "New" },
  { key: "Contacted", label: "Contacted" },
  { key: "Converted", label: "Converted" },
  { key: "Closed", label: "Closed" },
  { key: "due", label: "Follow up" },
  { key: "spam", label: "Spam" },
  { key: "trash", label: "Trash" },
];

const EMPTY_COUNTS = { all: 0, New: 0, Contacted: 0, Converted: 0, Closed: 0, spam: 0, due: 0, trash: 0 };

const AdminContact = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ?view=due opens a tab and ?open=<id> one enquiry (phone alerts use both).
  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get("view");
  const openId = searchParams.get("open");
  const tab = TABS.some((t) => t.key === viewParam) ? viewParam : "all";
  const [viewing, setViewing] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [counts, setCounts] = useState(EMPTY_COUNTS);

  // Any filter change starts again from page 1.
  const withPageReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const selectTab = (key) => {
    setSearchParams(key === "all" ? {} : { view: key }, { replace: true });
    setPage(1);
  };

  useEffect(() => {
    if (!openId) return;
    let mounted = true;
    api
      .get(`/api/contact/${encodeURIComponent(openId)}`)
      .then((res) => mounted && setViewing(res.data.contact))
      .catch((err) => mounted && setError(err.response?.data?.message || "Could not open this enquiry"));
    return () => {
      mounted = false;
    };
  }, [openId]);

  const closeViewing = useCallback(() => {
    setViewing(null);
    setSearchParams(
      (params) => {
        params.delete("open");
        return params;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  // Wait for a pause in typing before searching.
  useEffect(() => {
    const id = setTimeout(() => {
      const next = searchInput.trim();
      setSearch((prev) => {
        if (prev !== next) setPage(1);
        return next;
      });
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const buildParams = useCallback(
    (overrides = {}) => {
      const params = { page, limit: PAGE_SIZE, ...overrides };
      if (["spam", "due", "trash"].includes(tab)) params.tab = tab;
      else if (tab !== "all") params.status = tab;
      if (search) params.q = search;
      if (source) params.source = source;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      return params;
    },
    [page, tab, search, source, fromDate, toDate],
  );

  // Only the latest request may update the list, so a slow earlier search can't
  // overwrite a newer one.
  const latestRequest = useRef(0);

  const getContacts = useCallback(async () => {
    const requestId = ++latestRequest.current;
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/api/contact", { params: buildParams() });
      if (requestId !== latestRequest.current) return;
      setContacts(res.data?.contacts || []);
      setTotal(res.data?.total || 0);
      setPages(res.data?.pages || 1);
      setCounts({ ...EMPTY_COUNTS, ...(res.data?.counts || {}) });
    } catch (error) {
      console.error("Error fetching contacts:", error);
      setError(error.response?.data?.message || "Failed to load enquiries");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    getContacts();
  }, [getContacts]);

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      const res = await api.patch(`/api/contact/${id}/status`, { status: newStatus });
      if (res.data.success) getContacts();
    } catch (error) {
      console.error("Error updating status:", error);
      alert(error.response?.data?.message || "Failed to update status");
    }
  };

  const handleToggleSpam = async (id, isSpam) => {
    try {
      await api.patch(`/api/contact/${id}/spam`, { isSpam });
      getContacts();
    } catch (error) {
      console.error("Error updating spam flag:", error);
      alert(error.response?.data?.message || "Failed to update enquiry");
    }
  };

  const handleDeleteContact = async (id) => {
    if (!window.confirm("Move this enquiry to Trash? You can restore it later.")) {
      return;
    }
    try {
      await api.delete(`/api/contact/${id}`);
      getContacts();
    } catch (error) {
      console.error("Error deleting contact record:", error);
      alert(error.response?.data?.message || "Failed to delete record entry");
    }
  };

  const handleRestore = async (id) => {
    try {
      await api.patch(`/api/contact/${id}/restore`);
      getContacts();
    } catch (error) {
      console.error("Error restoring contact:", error);
      alert(error.response?.data?.message || "Failed to restore enquiry");
    }
  };

  /* Exports every lead matching the current tab and filters, not just the
     page on screen. */
  const exportToCSV = async () => {
    let rowsData;
    try {
      const res = await api.get("/api/contact", {
        params: buildParams({ page: 1, limit: EXPORT_LIMIT }),
      });
      rowsData = res.data?.contacts || [];
    } catch (error) {
      alert(error.response?.data?.message || "Failed to export enquiries");
      return;
    }

    // Quote every field so the estimator's multi-line message and any comma in
    // a company name cannot shift the columns.
    // Text typed by the public that starts with = + - @ would run as a formula
    // when the file is opened in Excel; a leading ' makes it plain text.
    const cell = (value) => {
      let text = String(value ?? "");
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      "ID,Source,Name,Company,Country Code,Phone,Email,Brand,Timeline,Estimated Metres,Estimated Weight,Message,Page,Came From,Follow Up,Notes,Status,Spam,Spam Reason,Date\n",
    ];
    const rows = rowsData.map((c, index) =>
      [
        index + 1,
        cell(c.source || "Enquiry Form"),
        cell(c.fullName),
        cell(c.company),
        cell(c.countryCode ? `+${c.countryCode}` : ""),
        cell(c.contactNumber),
        cell(c.email),
        cell(c.brand),
        cell(c.timeline),
        cell(c.estimate?.meters),
        cell(c.estimate?.weight),
        cell(c.message),
        cell(c.page),
        cell(c.referrer),
        cell(c.followUpAt && new Date(c.followUpAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })),
        cell(c.notes?.map((n) => n.text).join("\n")),
        cell(c.status || "New"),
        cell(c.isSpam ? "Yes" : "No"),
        cell(c.spamReason),
        cell(c.createdAt),
      ].join(","),
    );
    const blob = new Blob([headers + rows.join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", `Leads_Export_${new Date().toISOString().split("T")[0]}.csv`);
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const metricCards = [
    { label: "Total Leads", value: counts.all, color: "text-[#141C3A]", box: "bg-slate-50 text-[#141C3A] border-slate-100", Icon: Users },
    { label: "New", value: counts.New, color: "text-[#2563EB]", box: "bg-blue-50 text-[#2563EB] border-blue-100", Icon: Mail },
    { label: "Contacted", value: counts.Contacted, color: "text-amber-500", box: "bg-amber-50 text-amber-500 border-amber-100", Icon: PhoneCall },
    { label: "Converted", value: counts.Converted, color: "text-emerald-600", box: "bg-emerald-50 text-emerald-600 border-emerald-100", Icon: CheckCircle },
  ];

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-[#ECECEC] bg-white px-3 py-2.5 text-[14px] text-[#141C3A] font-medium focus:outline-none focus:border-slate-400";
  const labelClass = "text-[12px] font-semibold uppercase tracking-wider text-[#6D7487]";

  return (
    <AdminLayout title="Enquiries">
      <div>
        {/* TABS — bled back out to full width so they sit flush under the
            navbar inside the padded layout. */}
        <div className="-mx-4 -mt-4 mb-6 flex overflow-x-auto border-b border-[#ECECEC] bg-white px-4 sm:-mx-6 sm:-mt-6 sm:px-6 lg:-mx-10 lg:-mt-10 lg:px-10">
          {TABS.map(({ key, label }) => {
            const active = tab === key;
            const isSpamTab = key === "spam";
            return (
              <button
                key={key}
                onClick={() => selectTab(key)}
                className={`flex shrink-0 items-center gap-2.5 px-5 py-4 text-[14px] font-bold tracking-wide uppercase transition-all border-b-[3px] ${
                  active
                    ? isSpamTab
                      ? "border-red-500 text-red-600"
                      : "border-[#141C3A] text-[#141C3A]"
                    : "border-transparent text-[#8A8FA3] hover:text-[#5F6472]"
                }`}
              >
                <span
                  className={`flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                    active ? (isSpamTab ? "bg-red-500 text-white" : "bg-[#141C3A] text-white") : "bg-slate-100 text-[#6D7487]"
                  }`}
                >
                  {counts[key] ?? 0}
                </span>
                {label}
              </button>
            );
          })}
        </div>

        <div className="mx-auto max-w-[1600px]">
          {/* OVERVIEW CARDS (spam excluded) */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:mb-8 sm:gap-6 xl:grid-cols-4">
            {metricCards.map(({ label, value, color, box, Icon }) => (
              <div key={label} className="rounded-xl border border-[#ECECEC] bg-white p-4 sm:p-6 shadow-sm flex items-start justify-between">
                <div>
                  <div className="text-[11px] sm:text-[13px] font-semibold tracking-wider text-[#8A8FA3] uppercase">{label}</div>
                  <div className={`mt-2 text-[28px] sm:text-[38px] font-bold leading-none ${color}`}>{value}</div>
                </div>
                <div className={`hidden sm:block p-3 rounded-xl border ${box}`}>
                  <Icon size={20} />
                </div>
              </div>
            ))}
          </div>

          {/* FILTER TOOLBAR */}
          <div className="mb-6 grid grid-cols-1 items-end gap-4 rounded-xl border border-[#ECECEC] bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-12">
            <div className="sm:col-span-2 xl:col-span-4">
              <label className={labelClass} htmlFor="enquiry-search">Search</label>
              <div className="relative">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 mt-[3px] -translate-y-1/2 text-[#8A8FA3]" />
                <input
                  id="enquiry-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Name, phone, email, company, message"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>
            <div className="xl:col-span-2">
              <label className={labelClass}>Source</label>
              <select value={source} onChange={(e) => withPageReset(setSource)(e.target.value)} className={inputClass}>
                <option value="">All sources</option>
                <option value="Enquiry Form">Enquiry Form</option>
                <option value="Project Estimator">Project Estimator</option>
              </select>
            </div>
            <div className="xl:col-span-2">
              <label className={labelClass}>From Date</label>
              <input type="date" value={fromDate} onChange={(e) => withPageReset(setFromDate)(e.target.value)} className={inputClass} />
            </div>
            <div className="xl:col-span-2">
              <label className={labelClass}>To Date</label>
              <input type="date" value={toDate} onChange={(e) => withPageReset(setToDate)(e.target.value)} className={inputClass} />
            </div>
            <div className="flex gap-3 sm:col-span-2 xl:col-span-2">
              <button
                onClick={getContacts}
                title="Refresh"
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#ECECEC] bg-white px-3 py-2.5 text-[14px] font-semibold text-[#141C3A] hover:bg-[#FAFAFA] transition shadow-sm"
              >
                <RefreshCw size={15} />
              </button>
              <button
                onClick={exportToCSV}
                title="Download CSV of all matching enquiries"
                className="flex flex-[3] items-center justify-center gap-2 rounded-lg bg-[#C27847] px-3 py-2.5 text-[14px] font-semibold text-white hover:bg-[#a96537] transition shadow-sm"
              >
                <Download size={15} /> CSV
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-lg bg-red-50 border border-red-100 p-4 text-red-700 font-medium text-[14px]">
              {error}
            </div>
          )}

          {loading && contacts.length === 0 ? (
            <div className="flex h-[350px] items-center justify-center rounded-xl border border-dashed border-[#ECECEC] bg-white">
              <div className="flex flex-col items-center gap-2">
                <RefreshCw size={24} className="animate-spin text-slate-400" />
                <p className="text-[#8A8FA3] font-medium text-[14px]">Loading enquiries...</p>
              </div>
            </div>
          ) : (
            <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
              <ContactTable
                contacts={contacts}
                total={total}
                offset={(page - 1) * PAGE_SIZE}
                onStatusChange={handleUpdateStatus}
                onDelete={handleDeleteContact}
                onToggleSpam={handleToggleSpam}
                onRestore={handleRestore}
                viewing={viewing}
                onView={setViewing}
                onCloseView={closeViewing}
                onUpdated={(contact) => {
                  setViewing(contact);
                  getContacts();
                }}
              />
            </div>
          )}

          {/* PAGINATION */}
          {pages > 1 && (
            <div className="mt-6 flex items-center justify-between gap-4 text-[14px] text-[#6D7487]">
              <span>
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ECECEC] bg-white px-3 py-2 font-semibold text-[#141C3A] disabled:opacity-40"
                >
                  <ChevronLeft size={15} /> Prev
                </button>
                <span className="px-2">
                  Page {page} of {pages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  disabled={page >= pages}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ECECEC] bg-white px-3 py-2 font-semibold text-[#141C3A] disabled:opacity-40"
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminContact;
