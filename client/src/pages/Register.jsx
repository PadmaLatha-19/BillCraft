import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Building2,
  Briefcase,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import AuthShell from "../components/AuthShell";

const INITIAL_FORM = {
  fullName: "",
  email: "",
  businessName: "",
  role: "",
  phone: "",
  address: "",
  password: "",
  confirmPassword: "",
};

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.fullName.trim() || !form.email.trim() || !form.businessName.trim()) {
      setError("Full name, email, and business name are required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    const result = await register(form);
    setSubmitting(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    navigate("/profile");
  };

  return (
    <AuthShell
      title="Welcome to BillCraft"
      subtitle="Create your account to set up your business profile and start generating professional invoices."
    >
      <div className="auth-card auth-card-wide">
        <div className="auth-card-header">
          <h2>Create your account</h2>
          <p>Your registration details will appear in your profile.</p>
        </div>

        {error && <div className="auth-alert">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="reg-fullName">Full Name *</label>
              <div className="input-wrapper">
                <User size={18} />
                <input
                  id="reg-fullName"
                  type="text"
                  placeholder="Alex Morgan"
                  value={form.fullName}
                  onChange={handleChange("fullName")}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">Email Address *</label>
              <div className="input-wrapper">
                <Mail size={18} />
                <input
                  id="reg-email"
                  type="email"
                  placeholder="alex@company.com"
                  value={form.email}
                  onChange={handleChange("email")}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-businessName">Business Name *</label>
              <div className="input-wrapper">
                <Building2 size={18} />
                <input
                  id="reg-businessName"
                  type="text"
                  placeholder="Morgan Design Studio"
                  value={form.businessName}
                  onChange={handleChange("businessName")}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-role">Role / Title</label>
              <div className="input-wrapper">
                <Briefcase size={18} />
                <input
                  id="reg-role"
                  type="text"
                  placeholder="Business Owner"
                  value={form.role}
                  onChange={handleChange("role")}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-phone">Phone Number</label>
              <div className="input-wrapper">
                <Phone size={18} />
                <input
                  id="reg-phone"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={form.phone}
                  onChange={handleChange("phone")}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-address">Business Address</label>
              <div className="input-wrapper">
                <MapPin size={18} />
                <input
                  id="reg-address"
                  type="text"
                  placeholder="City, State / Street"
                  value={form.address}
                  onChange={handleChange("address")}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">Password *</label>
              <div className="input-wrapper">
                <Lock size={18} />
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 6 characters"
                  value={form.password}
                  onChange={handleChange("password")}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="icon-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-confirmPassword">Confirm Password *</label>
              <div className="input-wrapper">
                <Lock size={18} />
                <input
                  id="reg-confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={handleChange("confirmPassword")}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit-btn"
            disabled={submitting}
          >
            <span>{submitting ? "Creating Account..." : "Create Account"}</span>
            <ArrowRight size={18} />
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default Register;
