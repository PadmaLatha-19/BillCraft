import { useState } from "react";
import { Mail, Plus, X } from "lucide-react";
import { COUNTRIES, INDIAN_STATES } from "../utils/invoiceHelpers";

function PartyCard({
  heading,
  prefix,
  data,
  onChange,
  savedClients,
  selectedClientId,
  onSelectSavedClient,
}) {
  const [showEmail, setShowEmail] = useState(Boolean(data.email));
  const [showPan, setShowPan] = useState(Boolean(data.pan));

  const updateField = (field, value) => {
    onChange({ ...data, [field]: value });
  };

  const handleCountryChange = (countryName) => {
    const found = COUNTRIES.find((c) => c.name === countryName);
    onChange({
      ...data,
      country: countryName,
      dialCode: found ? found.dialCode : data.dialCode,
    });
  };

  const addCustomField = () => {
    const next = [...(data.customFields || []), { label: "", value: "" }];
    updateField("customFields", next);
  };

  const updateCustomField = (index, key, value) => {
    const next = (data.customFields || []).map((item, idx) =>
      idx === index ? { ...item, [key]: value } : item
    );
    updateField("customFields", next);
  };

  const removeCustomField = (index) => {
    const next = (data.customFields || []).filter((_, idx) => idx !== index);
    updateField("customFields", next);
  };

  return (
    <div className="party-card">
      <h3 className="party-card-title">{heading}</h3>

      {Array.isArray(savedClients) && onSelectSavedClient && (
        <div className="party-saved-picker">
          <label htmlFor="saved-client-select">Select Saved Client *</label>
          <select
            id="saved-client-select"
            className="inv-input"
            value={selectedClientId || ""}
            onChange={(e) => onSelectSavedClient(e.target.value)}
          >
            <option value="">
              {savedClients.length === 0
                ? "No saved clients found — add one in Clients"
                : "-- Choose a client from MongoDB --"}
            </option>
            {savedClients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.clientName}
                {c.companyName ? ` (${c.companyName})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="party-fields">
        <select
          className="inv-input"
          value={data.country}
          onChange={(e) => handleCountryChange(e.target.value)}
          aria-label={`${heading} Country`}
        >
          {COUNTRIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          className="inv-input"
          placeholder={`${prefix} Business Name (required)`}
          value={data.businessName}
          onChange={(e) => updateField("businessName", e.target.value)}
          required
        />

        <div className="inv-phone-group">
          <span className="inv-dial-code">{data.dialCode}</span>
          <input
            type="tel"
            className="inv-phone-input"
            placeholder="Phone number (optional)"
            value={data.phone}
            onChange={(e) => updateField("phone", e.target.value)}
          />
        </div>

        <input
          type="text"
          className="inv-input"
          placeholder={`${prefix} GSTIN (optional)`}
          value={data.gstin}
          onChange={(e) => updateField("gstin", e.target.value)}
        />

        <input
          type="text"
          className="inv-input"
          placeholder="Address (optional)"
          value={data.address}
          onChange={(e) => updateField("address", e.target.value)}
        />

        <div className="party-two-col">
          <input
            type="text"
            className="inv-input"
            placeholder="City (optional)"
            value={data.city}
            onChange={(e) => updateField("city", e.target.value)}
          />
          <input
            type="text"
            className="inv-input"
            placeholder="Postal Code / ZIP Code"
            value={data.postalCode}
            onChange={(e) => updateField("postalCode", e.target.value)}
          />
        </div>

        <select
          className="inv-input"
          value={data.state}
          onChange={(e) => updateField("state", e.target.value)}
          aria-label={`${heading} State`}
        >
          <option value="">State (optional)</option>
          {INDIAN_STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        {(showEmail || data.email) && (
          <div className="inv-inline-removable">
            <input
              type="email"
              className="inv-input"
              placeholder={`${prefix} Email`}
              value={data.email}
              onChange={(e) => updateField("email", e.target.value)}
            />
            <button
              type="button"
              className="inv-mini-remove"
              onClick={() => {
                updateField("email", "");
                setShowEmail(false);
              }}
              aria-label="Remove email"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {showPan && (
          <div className="inv-inline-removable">
            <input
              type="text"
              className="inv-input"
              placeholder={`${prefix} PAN`}
              value={data.pan}
              onChange={(e) => updateField("pan", e.target.value)}
            />
            <button
              type="button"
              className="inv-mini-remove"
              onClick={() => {
                updateField("pan", "");
                setShowPan(false);
              }}
              aria-label="Remove PAN"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {(data.customFields || []).map((cf, idx) => (
          <div className="inv-custom-row" key={idx}>
            <input
              type="text"
              className="inv-input"
              placeholder="Field label"
              value={cf.label}
              onChange={(e) => updateCustomField(idx, "label", e.target.value)}
            />
            <input
              type="text"
              className="inv-input"
              placeholder="Value"
              value={cf.value}
              onChange={(e) => updateCustomField(idx, "value", e.target.value)}
            />
            <button
              type="button"
              className="inv-mini-remove"
              onClick={() => removeCustomField(idx)}
              aria-label="Remove custom field"
            >
              <X size={15} />
            </button>
          </div>
        ))}

        <div className="party-quick-actions">
          {!showEmail && !data.email && (
            <button
              type="button"
              className="inv-text-action"
              onClick={() => setShowEmail(true)}
            >
              <Mail size={14} />
              <span>Add Email</span>
            </button>
          )}
          {!showPan && (
            <button
              type="button"
              className="inv-text-action"
              onClick={() => setShowPan(true)}
            >
              <Plus size={14} />
              <span>Add PAN</span>
            </button>
          )}
        </div>

        <button
          type="button"
          className="inv-text-action inv-text-action-block"
          onClick={addCustomField}
        >
          <Plus size={14} />
          <span>Add Custom Fields</span>
        </button>
      </div>
    </div>
  );
}

function InvoicePartiesSection({
  sender,
  client,
  savedClients,
  selectedClientId,
  onSelectSavedClient,
  onSenderChange,
  onClientChange,
}) {
  return (
    <div className="parties-grid">
      <PartyCard
        heading="Your Details"
        prefix="Your"
        data={sender}
        onChange={onSenderChange}
      />
      <PartyCard
        heading="Client's Details"
        prefix="Client's"
        data={client}
        savedClients={savedClients}
        selectedClientId={selectedClientId}
        onSelectSavedClient={onSelectSavedClient}
        onChange={onClientChange}
      />
    </div>
  );
}

export default InvoicePartiesSection;
