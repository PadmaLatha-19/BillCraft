import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, Bell, UserCircle } from "lucide-react";
import { useAuth } from "../context/useAuth";

const PAGE_META = {
  "/": {
    title: "Dashboard",
    subtitle: "Here's your business overview.",
  },
  "/create-invoice": {
    title: "Create Invoice",
    subtitle: "Draft and send a new invoice to your client.",
  },
  "/invoices": {
    title: "Invoice History",
    subtitle: "Review, filter, and manage your past invoices.",
  },
  "/tracking": {
    title: "Invoice Tracking",
    subtitle: "Track invoice payment progress and monitor outstanding payments.",
  },
  "/quotations": {
    title: "Quotations",
    subtitle: "Create estimates and convert accepted quotes into invoices.",
  },
  "/recurring-invoices": {
    title: "Recurring Invoices",
    subtitle: "Automate repeat billing schedules for retainer clients.",
  },
  "/clients": {
    title: "Clients",
    subtitle: "Manage your customer directory, contacts, and billing totals.",
  },
  "/products": {
    title: "Products & Services",
    subtitle: "Maintain reusable catalog items, rates, and tax categories.",
  },
  "/notifications": {
    title: "Notifications",
    subtitle: "Stay updated on payments, overdue alerts, and account activity.",
  },
  "/profile": {
    title: "Profile",
    subtitle: "View and manage your account and business details.",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Configure your billing preferences and workspace.",
  },
};

function Header() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const meta = PAGE_META[pathname] || PAGE_META["/"];

  const subtitle =
    pathname === "/" && user?.fullName
      ? `Welcome back, ${user.fullName}! ${meta.subtitle}`
      : meta.subtitle;

  return (
    <header className="header">
      <div className="header-title">
        <h2>{meta.title}</h2>
        <p>{subtitle}</p>
      </div>

      <div className="header-actions">
        <div className="search-box">
          <Search size={18} />
          <input type="text" placeholder="Search invoices..." />
        </div>

        <button
          className="notification-btn"
          type="button"
          aria-label="Notifications"
          onClick={() => navigate("/notifications")}
        >
          <Bell size={20} />
        </button>

        <Link to="/profile" className="user-profile" title="View Profile">
          <UserCircle size={32} />
          <div>
            <h4>{user?.fullName || "Admin"}</h4>
            <span>{user?.role || user?.businessName || "Business Owner"}</span>
          </div>
        </Link>
      </div>
    </header>
  );
}

export default Header;
