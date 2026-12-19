import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Building2,
  SlidersHorizontal,
  Percent,
  CreditCard,
  Palette,
  Bell,
  Globe,
  ShieldCheck,
  UserCircle,
  ChevronDown,
  User,
  Settings as SettingsIcon,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import { SETTINGS_SECTIONS } from "../utils/settingsConfig";

const SECTION_ICONS = {
  "business-profile": Building2,
  "invoice-preferences": SlidersHorizontal,
  "tax-settings": Percent,
  "payment-settings": CreditCard,
  appearance: Palette,
  notifications: Bell,
  regional: Globe,
  security: ShieldCheck,
};

function SettingsNavbar({ activeSection }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleNavigate = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  return (
    <header className="settings-topbar">
      <div className="settings-topbar-inner">
        <nav
          className="settings-nav-scroll"
          aria-label="Settings sections navigation"
        >
          {SETTINGS_SECTIONS.map((item) => {
            const Icon = SECTION_ICONS[item.slug] || Building2;
            const isSelected = activeSection === item.slug;

            return (
              <NavLink
                key={item.slug}
                to={`/settings/${item.slug}`}
                className={() =>
                  isSelected
                    ? "settings-nav-item active"
                    : "settings-nav-item"
                }
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="settings-profile-wrap" ref={dropdownRef}>
          <button
            type="button"
            className={`settings-profile-trigger ${menuOpen ? "open" : ""}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="User profile menu"
          >
            <UserCircle size={26} />
            <ChevronDown size={15} />
          </button>

          {menuOpen && (
            <div className="settings-profile-dropdown" role="menu">
              <div className="settings-dropdown-user">
                <strong>{user?.fullName || "Admin"}</strong>
                <span>{user?.email || "Account"}</span>
              </div>

              <button
                type="button"
                role="menuitem"
                className="settings-dropdown-item"
                onClick={() => handleNavigate("/profile")}
              >
                <User size={16} />
                <span>My Profile</span>
              </button>

              <button
                type="button"
                role="menuitem"
                className="settings-dropdown-item"
                onClick={() => handleNavigate("/settings/security")}
              >
                <SettingsIcon size={16} />
                <span>Account Settings</span>
              </button>

              <div className="settings-dropdown-divider" />

              <button
                type="button"
                role="menuitem"
                className="settings-dropdown-item danger"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default SettingsNavbar;
