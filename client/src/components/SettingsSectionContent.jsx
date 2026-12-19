import { useState } from "react";
import { Check, CheckCircle2 } from "lucide-react";

const ACCENT_SWATCHES = [
  { label: "Royal Purple", value: "#6c5ce7" },
  { label: "Emerald Green", value: "#146c53" },
  { label: "Deep Navy", value: "#1e293b" },
  { label: "Ocean Blue", value: "#2563eb" },
];

function SettingsField({ label, id, fullWidth = false, children }) {
  return (
    <div className={`settings-field ${fullWidth ? "full" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

function SettingsToggle({ title, description, checked, onChange }) {
  return (
    <label className="settings-toggle-row">
      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <input
        type="checkbox"
        className="settings-checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

function SettingsSectionContent({
  sectionMeta,
  settings,
  userEmail,
  savedNotice,
  saving = false,
  onUpdateGroup,
  onSave,
}) {
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");

  const slug = sectionMeta.slug;

  const handleSubmit = (e) => {
    e.preventDefault();
    setPasswordMsg("");
    setPasswordErr("");

    if (slug === "security" && (passwordForm.current || passwordForm.next)) {
      if (passwordForm.next.length < 6) {
        setPasswordErr("New password must be at least 6 characters.");
        return;
      }
      if (passwordForm.next !== passwordForm.confirm) {
        setPasswordErr("New password and confirmation do not match.");
        return;
      }
      setPasswordForm({ current: "", next: "", confirm: "" });
      setPasswordMsg("Security preferences and password updated.");
    }

    onSave(sectionMeta.label);
  };

  return (
    <form className="settings-card" onSubmit={handleSubmit}>
      <div className="settings-card-head">
        <h2>{sectionMeta.label}</h2>
        <p>{sectionMeta.description}</p>
      </div>

      {savedNotice && (
        <div className="settings-save-banner" role="status">
          <CheckCircle2 size={16} />
          <span>{passwordMsg || savedNotice}</span>
        </div>
      )}

      {passwordErr && <div className="auth-alert">{passwordErr}</div>}

      {slug === "business-profile" && (
        <div className="settings-form-grid">
          <SettingsField label="Business Name" id="bp-name">
            <input
              id="bp-name"
              type="text"
              value={settings.businessProfile.businessName}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "businessName", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="Business Email" id="bp-email">
            <input
              id="bp-email"
              type="email"
              value={settings.businessProfile.email}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "email", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="Phone Number" id="bp-phone">
            <input
              id="bp-phone"
              type="tel"
              value={settings.businessProfile.phone}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "phone", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="Website" id="bp-website">
            <input
              id="bp-website"
              type="url"
              value={settings.businessProfile.website}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "website", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="GSTIN / Tax ID" id="bp-taxId">
            <input
              id="bp-taxId"
              type="text"
              value={settings.businessProfile.taxId}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "taxId", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="City" id="bp-city">
            <input
              id="bp-city"
              type="text"
              value={settings.businessProfile.city}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "city", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="State" id="bp-state">
            <input
              id="bp-state"
              type="text"
              value={settings.businessProfile.state}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "state", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="Postal Code" id="bp-postal">
            <input
              id="bp-postal"
              type="text"
              value={settings.businessProfile.postalCode}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "postalCode", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="Business Address" id="bp-address" fullWidth>
            <input
              id="bp-address"
              type="text"
              value={settings.businessProfile.address}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "address", e.target.value)
              }
            />
          </SettingsField>

          <SettingsField label="Business Logo URL (optional)" id="bp-logo" fullWidth>
            <input
              id="bp-logo"
              type="text"
              placeholder="https://example.com/logo.png or base64 data URI"
              value={settings.businessProfile.logo || ""}
              onChange={(e) =>
                onUpdateGroup("businessProfile", "logo", e.target.value)
              }
            />
          </SettingsField>
        </div>
      )}

      {slug === "invoice-preferences" && (
        <div className="settings-stack">
          <div className="settings-form-grid">
            <SettingsField label="Invoice Number Prefix" id="ip-prefix">
              <input
                id="ip-prefix"
                type="text"
                value={settings.invoicePreferences.prefix}
                onChange={(e) =>
                  onUpdateGroup("invoicePreferences", "prefix", e.target.value)
                }
              />
            </SettingsField>

            <SettingsField label="Next Invoice Sequence" id="ip-seq">
              <input
                id="ip-seq"
                type="number"
                min="1"
                value={settings.invoicePreferences.nextNumber}
                onChange={(e) =>
                  onUpdateGroup(
                    "invoicePreferences",
                    "nextNumber",
                    e.target.value
                  )
                }
              />
            </SettingsField>

            <SettingsField label="Default Payment Terms" id="ip-terms">
              <select
                id="ip-terms"
                value={settings.invoicePreferences.paymentTerms}
                onChange={(e) =>
                  onUpdateGroup(
                    "invoicePreferences",
                    "paymentTerms",
                    e.target.value
                  )
                }
              >
                <option value="Due on Receipt">Due on Receipt</option>
                <option value="Net 7">Net 7 Days</option>
                <option value="Net 15">Net 15 Days</option>
                <option value="Net 30">Net 30 Days</option>
                <option value="Net 60">Net 60 Days</option>
              </select>
            </SettingsField>
          </div>

          <SettingsToggle
            title="Auto-save Invoice Drafts"
            description="Automatically save work-in-progress invoices locally as you edit."
            checked={settings.invoicePreferences.autoSaveDrafts}
            onChange={(val) =>
              onUpdateGroup("invoicePreferences", "autoSaveDrafts", val)
            }
          />

          <div className="settings-form-grid">
            <SettingsField label="Default Invoice Notes" id="ip-notes" fullWidth>
              <textarea
                id="ip-notes"
                rows={2}
                value={settings.invoicePreferences.defaultNotes}
                onChange={(e) =>
                  onUpdateGroup(
                    "invoicePreferences",
                    "defaultNotes",
                    e.target.value
                  )
                }
              />
            </SettingsField>

            <SettingsField
              label="Default Terms & Conditions"
              id="ip-defaultTerms"
              fullWidth
            >
              <textarea
                id="ip-defaultTerms"
                rows={2}
                value={settings.invoicePreferences.defaultTerms}
                onChange={(e) =>
                  onUpdateGroup(
                    "invoicePreferences",
                    "defaultTerms",
                    e.target.value
                  )
                }
              />
            </SettingsField>
          </div>
        </div>
      )}

      {slug === "tax-settings" && (
        <div className="settings-stack">
          <SettingsToggle
            title="Enable Tax Calculation"
            description="Include automatic tax columns and breakdowns on new invoices."
            checked={settings.taxSettings.enableTax}
            onChange={(val) => onUpdateGroup("taxSettings", "enableTax", val)}
          />

          <div className="settings-form-grid">
            <SettingsField label="Default Tax Regime" id="ts-type">
              <select
                id="ts-type"
                value={settings.taxSettings.taxType === "IGST" ? "IGST" : "GST"}
                onChange={(e) =>
                  onUpdateGroup("taxSettings", "taxType", e.target.value)
                }
              >
                <option value="GST">GST (CGST + SGST Intra-state)</option>
                <option value="IGST">IGST (Inter-state)</option>
              </select>
            </SettingsField>

            <SettingsField label="Default Tax Rate (%)" id="ts-rate">
              <input
                id="ts-rate"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={settings.taxSettings.defaultRate}
                onChange={(e) =>
                  onUpdateGroup("taxSettings", "defaultRate", e.target.value)
                }
              />
            </SettingsField>

            <SettingsField label="Tax Registration Label" id="ts-regLabel">
              <input
                id="ts-regLabel"
                type="text"
                value={settings.taxSettings.registrationLabel}
                onChange={(e) =>
                  onUpdateGroup(
                    "taxSettings",
                    "registrationLabel",
                    e.target.value
                  )
                }
              />
            </SettingsField>
          </div>

          <SettingsToggle
            title="Tax-Inclusive Item Pricing"
            description="Treat item unit rates as already including applicable taxes."
            checked={settings.taxSettings.inclusivePricing}
            onChange={(val) =>
              onUpdateGroup("taxSettings", "inclusivePricing", val)
            }
          />
        </div>
      )}

      {slug === "payment-settings" && (
        <div className="settings-stack">
          <div className="settings-form-grid">
            <SettingsField label="Bank Name" id="ps-bank">
              <input
                id="ps-bank"
                type="text"
                value={settings.paymentSettings.bankName}
                onChange={(e) =>
                  onUpdateGroup("paymentSettings", "bankName", e.target.value)
                }
              />
            </SettingsField>

            <SettingsField label="Account Holder Name" id="ps-holder">
              <input
                id="ps-holder"
                type="text"
                value={settings.paymentSettings.accountHolder}
                onChange={(e) =>
                  onUpdateGroup(
                    "paymentSettings",
                    "accountHolder",
                    e.target.value
                  )
                }
              />
            </SettingsField>

            <SettingsField label="Account Number" id="ps-acc">
              <input
                id="ps-acc"
                type="text"
                value={settings.paymentSettings.accountNumber}
                onChange={(e) =>
                  onUpdateGroup(
                    "paymentSettings",
                    "accountNumber",
                    e.target.value
                  )
                }
              />
            </SettingsField>

            <SettingsField label="IFSC / Routing Code" id="ps-ifsc">
              <input
                id="ps-ifsc"
                type="text"
                value={settings.paymentSettings.ifscCode}
                onChange={(e) =>
                  onUpdateGroup("paymentSettings", "ifscCode", e.target.value)
                }
              />
            </SettingsField>

            <SettingsField label="UPI ID" id="ps-upi" fullWidth>
              <input
                id="ps-upi"
                type="text"
                placeholder="business@upi"
                value={settings.paymentSettings.upiId}
                onChange={(e) =>
                  onUpdateGroup("paymentSettings", "upiId", e.target.value)
                }
              />
            </SettingsField>
          </div>

          <div className="settings-subpanel">
            <h4>Accepted Payment Methods</h4>
            <div className="settings-methods-grid">
              <SettingsToggle
                title="Bank Transfer (NEFT / ACH)"
                description="Show bank transfer instructions on invoices."
                checked={settings.paymentSettings.acceptBankTransfer}
                onChange={(val) =>
                  onUpdateGroup("paymentSettings", "acceptBankTransfer", val)
                }
              />
              <SettingsToggle
                title="UPI Payments"
                description="Display UPI ID and QR details for instant payment."
                checked={settings.paymentSettings.acceptUpi}
                onChange={(val) =>
                  onUpdateGroup("paymentSettings", "acceptUpi", val)
                }
              />
              <SettingsToggle
                title="Credit / Debit Card"
                description="Allow online card settlement links."
                checked={settings.paymentSettings.acceptCard}
                onChange={(val) =>
                  onUpdateGroup("paymentSettings", "acceptCard", val)
                }
              />
              <SettingsToggle
                title="Cash / Cheque"
                description="Accept offline cash or cheque payments."
                checked={settings.paymentSettings.acceptCash}
                onChange={(val) =>
                  onUpdateGroup("paymentSettings", "acceptCash", val)
                }
              />
            </div>
          </div>
        </div>
      )}

      {slug === "appearance" && (
        <div className="settings-stack">
          <div className="settings-form-grid">
            <SettingsField label="Invoice Template Style" id="ap-template">
              <select
                id="ap-template"
                value={settings.appearance.template}
                onChange={(e) =>
                  onUpdateGroup("appearance", "template", e.target.value)
                }
              >
                <option value="Modern">Modern SaaS</option>
                <option value="Classic">Classic Corporate</option>
                <option value="Minimal">Minimal Clean</option>
              </select>
            </SettingsField>

            <SettingsField label="PDF Paper Size" id="ap-paper">
              <select
                id="ap-paper"
                value={settings.appearance.paperSize}
                onChange={(e) =>
                  onUpdateGroup("appearance", "paperSize", e.target.value)
                }
              >
                <option value="A4">A4 (210 × 297 mm)</option>
                <option value="Letter">US Letter (8.5 × 11 in)</option>
              </select>
            </SettingsField>
          </div>

          <div className="settings-subpanel">
            <h4>Invoice Brand Color</h4>
            <div className="settings-swatch-row">
              {ACCENT_SWATCHES.map((swatch) => {
                const isSelected =
                  settings.appearance.accentColor === swatch.value;
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    className={`settings-swatch-btn ${
                      isSelected ? "selected" : ""
                    }`}
                    onClick={() =>
                      onUpdateGroup("appearance", "accentColor", swatch.value)
                    }
                  >
                    <span
                      className="settings-swatch-dot"
                      style={{ backgroundColor: swatch.value }}
                    >
                      {isSelected && <Check size={12} />}
                    </span>
                    <span>{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <SettingsToggle
            title="Show Business Logo"
            description="Include your uploaded logo in invoice headers and PDF exports."
            checked={settings.appearance.showLogo}
            onChange={(val) => onUpdateGroup("appearance", "showLogo", val)}
          />

          <SettingsToggle
            title="Show Authorized Signature Line"
            description="Display the signature block at the bottom of generated invoices."
            checked={settings.appearance.showSignature}
            onChange={(val) =>
              onUpdateGroup("appearance", "showSignature", val)
            }
          />
        </div>
      )}

      {slug === "notifications" && (
        <div className="settings-stack">
          <SettingsToggle
            title="Invoice Sent Confirmation"
            description="Notify me via email whenever an invoice is dispatched to a client."
            checked={settings.notifications.invoiceSentEmail}
            onChange={(val) =>
              onUpdateGroup("notifications", "invoiceSentEmail", val)
            }
          />
          <SettingsToggle
            title="Payment Received Alerts"
            description="Send an instant email notification when a customer completes payment."
            checked={settings.notifications.paymentReceivedEmail}
            onChange={(val) =>
              onUpdateGroup("notifications", "paymentReceivedEmail", val)
            }
          />
          <SettingsToggle
            title="Overdue Payment Reminders"
            description="Receive reminders when an invoice passes its scheduled due date."
            checked={settings.notifications.overdueReminderEmail}
            onChange={(val) =>
              onUpdateGroup("notifications", "overdueReminderEmail", val)
            }
          />
          <SettingsToggle
            title="Weekly Revenue Digest"
            description="Get a weekly summary of collected revenue and pending balances."
            checked={settings.notifications.weeklyDigestEmail}
            onChange={(val) =>
              onUpdateGroup("notifications", "weeklyDigestEmail", val)
            }
          />
        </div>
      )}

      {slug === "regional" && (
        <div className="settings-form-grid">
          <SettingsField label="Default Currency" id="rg-currency">
            <select
              id="rg-currency"
              value={settings.regional.currency}
              onChange={(e) =>
                onUpdateGroup("regional", "currency", e.target.value)
              }
            >
              <option value="INR">Indian Rupee (INR, ₹)</option>
              <option value="USD">US Dollar (USD, $)</option>
              <option value="EUR">Euro (EUR, €)</option>
              <option value="GBP">British Pound (GBP, £)</option>
            </select>
          </SettingsField>

          <SettingsField label="Country / Region" id="rg-country">
            <select
              id="rg-country"
              value={settings.regional.country}
              onChange={(e) =>
                onUpdateGroup("regional", "country", e.target.value)
              }
            >
              <option value="India">India</option>
              <option value="United States">United States</option>
              <option value="United Kingdom">United Kingdom</option>
              <option value="Canada">Canada</option>
              <option value="Australia">Australia</option>
            </select>
          </SettingsField>

          <SettingsField label="Timezone" id="rg-timezone">
            <select
              id="rg-timezone"
              value={settings.regional.timezone}
              onChange={(e) =>
                onUpdateGroup("regional", "timezone", e.target.value)
              }
            >
              <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST)</option>
              <option value="America/New_York (EST)">
                America/New_York (EST)
              </option>
              <option value="Europe/London (GMT)">Europe/London (GMT)</option>
              <option value="UTC">UTC</option>
            </select>
          </SettingsField>

          <SettingsField label="Date Format" id="rg-dateFormat">
            <select
              id="rg-dateFormat"
              value={settings.regional.dateFormat}
              onChange={(e) =>
                onUpdateGroup("regional", "dateFormat", e.target.value)
              }
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </SettingsField>
        </div>
      )}

      {slug === "security" && (
        <div className="settings-stack">
          <div className="settings-form-grid">
            <SettingsField label="Account Email" id="sec-email" fullWidth>
              <input
                id="sec-email"
                type="email"
                value={userEmail || settings.businessProfile.email}
                disabled
              />
            </SettingsField>

            <SettingsField label="Current Password" id="sec-cur">
              <input
                id="sec-cur"
                type="password"
                placeholder="Enter current password"
                value={passwordForm.current}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    current: e.target.value,
                  }))
                }
              />
            </SettingsField>

            <SettingsField label="Session Timeout" id="sec-timeout">
              <select
                id="sec-timeout"
                value={settings.security.sessionTimeout}
                onChange={(e) =>
                  onUpdateGroup("security", "sessionTimeout", e.target.value)
                }
              >
                <option value="15 minutes">15 minutes</option>
                <option value="30 minutes">30 minutes</option>
                <option value="1 hour">1 hour</option>
                <option value="8 hours">8 hours</option>
              </select>
            </SettingsField>

            <SettingsField label="New Password" id="sec-next">
              <input
                id="sec-next"
                type="password"
                placeholder="Min. 6 characters"
                value={passwordForm.next}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, next: e.target.value }))
                }
              />
            </SettingsField>

            <SettingsField label="Confirm New Password" id="sec-confirm">
              <input
                id="sec-confirm"
                type="password"
                placeholder="Re-enter new password"
                value={passwordForm.confirm}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    confirm: e.target.value,
                  }))
                }
              />
            </SettingsField>
          </div>

          <SettingsToggle
            title="Two-Factor Authentication (2FA)"
            description="Require a verification step when signing in from a new browser."
            checked={settings.security.twoFactorEnabled}
            onChange={(val) =>
              onUpdateGroup("security", "twoFactorEnabled", val)
            }
          />
        </div>
      )}

      <div className="settings-card-footer">
        <button
          type="submit"
          className="settings-save-btn"
          disabled={saving}
        >
          {saving ? "Saving..." : `Save ${sectionMeta.label}`}
        </button>
      </div>
    </form>
  );
}

export default SettingsSectionContent;
