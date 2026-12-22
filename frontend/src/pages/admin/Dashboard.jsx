import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import PhoneAlertsCard from "../../components/admin/PhoneAlertsCard.jsx";
import api from "../../utils/serviceAPI";

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.get("/api/blog", { params: { view: "card" } }),
      // One row is enough: the response carries the totals.
      api.get("/api/contact", { params: { limit: 1 } }),
    ])
      .then(([blogsRes, contactsRes]) => {
        if (!mounted) return;
        const counts = contactsRes.data.counts ?? {};
        setStats({
          fresh: counts.New ?? 0,
          due: counts.due ?? 0,
          enquiries: counts.all ?? contactsRes.data.total ?? 0,
          blogs: blogsRes.data.blogs?.length ?? 0,
        });
      })
      .catch((err) => {
        console.error("Error fetching stats:", err);
        // Never show zeros here: that reads as "no enquiries came in".
        if (mounted) setError("Could not load the numbers. Check your connection and refresh.");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const cards = [
    { label: "New enquiries", value: stats?.fresh, hint: "Waiting for a reply", to: "/admin/enquiries?view=New" },
    { label: "Follow-ups due", value: stats?.due, hint: "Today or overdue", to: "/admin/enquiries?view=due" },
    { label: "All enquiries", value: stats?.enquiries, hint: "Without spam", to: "/admin/enquiries" },
    { label: "Blogs", value: stats?.blogs, hint: "Published articles", to: "/admin/blogs" },
  ];

  return (
    <AdminLayout title="Dashboard">
      <div className="mb-6 sm:mb-8">
        <h1 className="h1 text-[#141C3A]">Welcome to Admin Dashboard</h1>
        <p className="mt-2 text-[15px] text-[#6D7487]">
          Here's an overview of your content and enquiries.
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-lg border border-red-100 bg-red-50 p-4 text-[14px] font-medium text-red-700">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
          {cards.map(({ label, value, hint, to }) => (
            <Link
              key={label}
              to={to}
              className="rounded-[20px] border border-[#ECECEC] bg-white p-5 shadow-sm transition hover:shadow-md sm:rounded-[28px] sm:p-8"
            >
              <h2 className="text-[14px] font-medium text-[#6D7487] sm:text-[15px]">{label}</h2>
              {stats ? (
                <p className="h1 mt-3 text-[#141C3A]">{value}</p>
              ) : (
                <div className="mt-3 h-10 w-16 animate-pulse rounded bg-gray-200" />
              )}
              <p className="mt-2 text-[12px] text-[#6D7487]">{hint}</p>
            </Link>
          ))}
        </div>
      )}

      <PhoneAlertsCard />
    </AdminLayout>
  );
};

export default Dashboard;
