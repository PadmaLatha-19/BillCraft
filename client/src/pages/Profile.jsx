import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Building2,
  Briefcase,
  Phone,
  MapPin,
  Calendar,
  Pencil,
  Check,
  X,
  LogOut,
  FileBadge2,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import * as authService from "../services/authService";
import * as settingsService from "../services/settingsService";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";

function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(isoString) {
  if (!isoString) return "Active Account";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Active Account";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [profileData, setProfileData] = useState({
    fullName: user?.fullName || user?.name || "",
    email: user?.email || "",
    businessName: user?.businessName || "",
    role: user?.role || "Business Owner",
    phone: user?.phone || "",
    address: user?.address || "",
    gstin: "",
    createdAt: user?.createdAt || null,
  });

  const [form, setForm] = useState({
    businessName: "",
    role: "",
    phone: "",
    address: "",
    gstin: "",
  });

  useEffect(() => {
    let active = true;
    Promise.all([authService.getProfile(), settingsService.getSettings()])
      .then(([profileRes, settingsRes]) => {
        if (!active) return;
        const apiUser = profileRes?.user || {};
        const bp = settingsRes?.settings?.businessProfile || {};

        setProfileData({
          fullName: apiUser.name || user?.fullName || "",
          email: apiUser.email || user?.email || "",
          businessName: bp.businessName || user?.businessName || "",
          role: user?.role || "Business Owner",
          phone: bp.phone || user?.phone || "",
          address: bp.address || user?.address || "",
          gstin: bp.gstin || "",
          createdAt: settingsRes?.settings?.createdAt || user?.createdAt || null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err.message || "Unable to load profile details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.fullName, user?.email, user?.businessName, user?.role, user?.phone, user?.address, user?.createdAt]);

  if (!user) return null;

  const detailItems = [
    { label: "Full Name", value: profileData.fullName, icon: User },
    { label: "Email Address", value: profileData.email, icon: Mail },
    { label: "Business Name", value: profileData.businessName, icon: Building2 },
    { label: "Role / Title", value: profileData.role, icon: Briefcase },
    { label: "Phone Number", value: profileData.phone, icon: Phone },
    { label: "GSTIN", value: profileData.gstin, icon: FileBadge2 },
    { label: "Business Address", value: profileData.address, icon: MapPin },
    { label: "Member Since", value: formatDate(profileData.createdAt), icon: Calendar },
  ];

  const handleStartEdit = () => {
    setForm({
      businessName: profileData.businessName || "",
      role: profileData.role || "Business Owner",
      phone: profileData.phone || "",
      address: profileData.address || "",
      gstin: profileData.gstin || "",
    });
    setStatusMsg("");
    setErrorMsg("");
    setIsEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!form.businessName.trim()) {
      setErrorMsg("Business name cannot be empty.");
      return;
    }

    setSaving(true);
    const result = await updateProfile({
      fullName: profileData.fullName,
      email: profileData.email,
      businessName: form.businessName,
      role: form.role,
      phone: form.phone,
      address: form.address,
      gstin: form.gstin,
    });
    setSaving(false);

    if (!result.success) {
      setErrorMsg(result.error || "Could not update business profile.");
      return;
    }

    setProfileData((prev) => ({
      ...prev,
      businessName: form.businessName.trim(),
      role: form.role.trim() || "Business Owner",
      phone: form.phone.trim(),
      address: form.address.trim(),
      gstin: form.gstin.trim(),
    }));
    setIsEditing(false);
    setStatusMsg("Business profile details saved to MongoDB.");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (loading) {
    return <LoadingState message="Loading profile..." />;
  }

  return (
    <div className="profile-page">
      <div className="profile-banner">
        <div className="profile-identity">
          <div className="profile-avatar">
            {getInitials(profileData.fullName)}
          </div>
          <div>
            <h2>{profileData.fullName}</h2>
            <p>
              {profileData.role || "Business Owner"}
              {profileData.businessName ? ` · ${profileData.businessName}` : ""}
            </p>
            <span className="profile-email-tag">{profileData.email}</span>
          </div>
        </div>

        <div className="profile-banner-actions">
          {!isEditing && (
            <button
              type="button"
              className="btn-secondary"
              onClick={handleStartEdit}
            >
              <Pencil size={16} />
              <span>Edit Business Profile</span>
            </button>
          )}
          <button
            type="button"
            className="btn-danger-outline"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <FeedbackBanner
        type="success"
        message={statusMsg}
        onDismiss={() => setStatusMsg("")}
      />
      <FeedbackBanner
        type="error"
        message={errorMsg}
        onDismiss={() => setErrorMsg("")}
      />

      <div className="profile-card">
        <div className="profile-card-header">
          <h3>Account &amp; Business Details</h3>
          <p>
            Account identity is loaded from your user profile; business details
            sync with Invoice Settings.
          </p>
        </div>

        {isEditing ? (
          <form className="profile-edit-form" onSubmit={handleSave}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="prof-businessName">Business Name *</label>
                <input
                  id="prof-businessName"
                  className="plain-input"
                  type="text"
                  value={form.businessName}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      businessName: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="prof-role">Role / Title</label>
                <input
                  id="prof-role"
                  className="plain-input"
                  type="text"
                  value={form.role}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, role: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="prof-phone">Phone Number</label>
                <input
                  id="prof-phone"
                  className="plain-input"
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="prof-gstin">GSTIN</label>
                <input
                  id="prof-gstin"
                  className="plain-input"
                  type="text"
                  value={form.gstin}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, gstin: e.target.value }))
                  }
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="prof-address">Business Address</label>
                <input
                  id="prof-address"
                  className="plain-input"
                  type="text"
                  value={form.address}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, address: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="profile-edit-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsEditing(false)}
                disabled={saving}
              >
                <X size={16} />
                <span>Cancel</span>
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                <Check size={16} />
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-details-grid">
            {detailItems.map((item) => {
              const Icon = item.icon;
              return (
                <div className="profile-detail-item" key={item.label}>
                  <div className="profile-detail-icon">
                    <Icon size={18} />
                  </div>
                  <div>
                    <span className="profile-detail-label">{item.label}</span>
                    <p className="profile-detail-value">
                      {item.value || "Not provided"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Profile;
