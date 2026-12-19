import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  Activity,
  ClipboardList,
  RefreshCw,
  Users,
  Package,
  Bell,
  Settings,
  Receipt,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/useAuth";

const MENU_GROUPS = [
  {
    label: "OVERVIEW",
    items: [
      { name: "Dashboard", path: "/", icon: LayoutDashboard },
    ],
  },
  {
    label: "SALES",
    items: [
      { name: "Create Invoice", path: "/create-invoice", icon: PlusCircle },
      { name: "Invoice History", path: "/invoices", icon: FileText },
      { name: "Invoice Tracking", path: "/tracking", icon: Activity },
      { name: "Quotations", path: "/quotations", icon: ClipboardList },
      { name: "Recurring Invoices", path: "/recurring-invoices", icon: RefreshCw },
    ],
  },
  {
    label: "MANAGEMENT",
    items: [
      { name: "Clients", path: "/clients", icon: Users },
      { name: "Products & Services", path: "/products", icon: Package },
    ],
  },
  {
    label: null,
    items: [
      { name: "Notifications", path: "/notifications", icon: Bell },
      { name: "Settings", path: "/settings", icon: Settings },
    ],
  },
];

function Sidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-logo">
          <Receipt size={26} />
          <h2>BillCraft</h2>
        </div>

        <nav className="sidebar-groups" aria-label="Main navigation">
          {MENU_GROUPS.map((group, idx) => (
            <div
              key={group.label || `group-${idx}`}
              className={`sidebar-group ${!group.label ? "sidebar-group-footer" : ""}`}
            >
              {group.label && (
                <span className="sidebar-group-label">{group.label}</span>
              )}
              <div className="sidebar-menu">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      end={item.path === "/"}
                      className={({ isActive }) =>
                        isActive ? "nav-link active" : "nav-link"
                      }
                    >
                      <Icon size={19} />
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <button
        type="button"
        className="nav-link sidebar-logout"
        onClick={handleLogout}
      >
        <LogOut size={19} />
        <span>Sign Out</span>
      </button>
    </aside>
  );
}

export default Sidebar;
