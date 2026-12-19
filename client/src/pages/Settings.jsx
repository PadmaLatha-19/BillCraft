import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import * as settingsService from "../services/settingsService";
import SettingsNavbar from "../components/SettingsNavbar";
import SettingsSectionContent from "../components/SettingsSectionContent";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";
import {
  SETTINGS_SECTIONS,
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
} from "../utils/settingsConfig";

function mergeBackendSettings(localDefaults, serverSettings) {
  if (!serverSettings) return localDefaults;
  const bp = serverSettings.businessProfile || {};
  const ts = serverSettings.taxSettings || {};
  const pp = serverSettings.paymentPreferences || {};

  return {
    ...localDefaults,
    businessProfile: {
      ...localDefaults.businessProfile,
      businessName: bp.businessName ?? localDefaults.businessProfile.businessName,
      email: bp.email ?? localDefaults.businessProfile.email,
      phone: bp.phone ?? localDefaults.businessProfile.phone,
      address: bp.address ?? localDefaults.businessProfile.address,
      taxId: bp.gstin ?? localDefaults.businessProfile.taxId,
      logo: bp.logo ?? localDefaults.businessProfile.logo ?? "",
    },
    taxSettings: {
      ...localDefaults.taxSettings,
      enableTax: ts.enabled !== undefined ? ts.enabled : localDefaults.taxSettings.enableTax,
      defaultRate:
        ts.defaultRate !== undefined
          ? String(ts.defaultRate)
          : localDefaults.taxSettings.defaultRate,
      taxType: ts.taxType || "GST",
    },
    paymentSettings: {
      ...localDefaults.paymentSettings,
      upiId: pp.upiId ?? localDefaults.paymentSettings.upiId,
      bankName: pp.bankName ?? localDefaults.paymentSettings.bankName,
      accountNumber: pp.accountNumber ?? localDefaults.paymentSettings.accountNumber,
      ifscCode: pp.ifscCode ?? localDefaults.paymentSettings.ifscCode,
    },
    invoicePreferences: {
      ...localDefaults.invoicePreferences,
      paymentTerms: pp.paymentTerms ?? localDefaults.invoicePreferences.paymentTerms,
    },
  };
}

function Settings() {
  const { user } = useAuth();
  const { section } = useParams();

  const [settings, setSettings] = useState(() => loadSettings(user));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [savedNotice, setSavedNotice] = useState(null);

  useEffect(() => {
    let active = true;
    settingsService
      .getSettings()
      .then((res) => {
        if (!active) return;
        const base = {
          ...DEFAULT_SETTINGS,
          ...loadSettings(user),
        };
        setSettings(mergeBackendSettings(base, res.settings));
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message || "Unable to load invoice settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const activeSlug = section || "business-profile";
  const sectionMeta = SETTINGS_SECTIONS.find((s) => s.slug === activeSlug);

  if (!sectionMeta) {
    return <Navigate to="/settings/business-profile" replace />;
  }

  const handleUpdateGroup = (group, key, value) => {
    setSavedNotice(null);
    setLoadError("");
    setSettings((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [key]: value,
      },
    }));
  };

  const handleSave = async (label) => {
    setLoadError("");
    setSaving(true);

    try {
      const backendPayload = {
        businessProfile: {
          businessName: settings.businessProfile.businessName,
          email: settings.businessProfile.email,
          phone: settings.businessProfile.phone,
          address: settings.businessProfile.address,
          gstin: settings.businessProfile.taxId,
          logo: settings.businessProfile.logo || "",
        },
        taxSettings: {
          enabled: Boolean(settings.taxSettings.enableTax),
          defaultRate: Number(settings.taxSettings.defaultRate) || 0,
          taxType: settings.taxSettings.taxType === "IGST" ? "IGST" : "GST",
        },
        paymentPreferences: {
          upiId: settings.paymentSettings.upiId,
          bankName: settings.paymentSettings.bankName,
          accountNumber: settings.paymentSettings.accountNumber,
          ifscCode: settings.paymentSettings.ifscCode,
          paymentTerms: settings.invoicePreferences.paymentTerms,
        },
      };

      const res = await settingsService.updateSettings(backendPayload);
      const merged = mergeBackendSettings(settings, res.settings);
      setSettings(merged);
      saveSettings(merged);

      setSavedNotice({
        slug: sectionMeta.slug,
        message: `${label} saved to MongoDB successfully.`,
      });
    } catch (err) {
      setLoadError(err.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const activeNotice =
    savedNotice?.slug === sectionMeta.slug ? savedNotice.message : "";

  return (
    <div className="settings-shell">
      <SettingsNavbar activeSection={sectionMeta.slug} />

      <div className="settings-content-area">
        {loadError && (
          <FeedbackBanner
            type="error"
            message={loadError}
            onDismiss={() => setLoadError("")}
          />
        )}

        {loading ? (
          <LoadingState message="Loading invoice settings..." />
        ) : (
          <SettingsSectionContent
            key={sectionMeta.slug}
            sectionMeta={sectionMeta}
            settings={settings}
            userEmail={user?.email}
            savedNotice={activeNotice}
            saving={saving}
            onUpdateGroup={handleUpdateGroup}
            onSave={handleSave}
          />
        )}
      </div>
    </div>
  );
}

export default Settings;
