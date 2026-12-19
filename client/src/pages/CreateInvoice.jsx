import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Pencil,
  Plus,
  ImagePlus,
  Percent,
  Columns3,
  ChevronRight,
  FileText,
  StickyNote,
  Paperclip,
  Info,
  Phone,
  X,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import * as clientService from "../services/clientService";
import * as productService from "../services/productService";
import * as settingsService from "../services/settingsService";
import * as invoiceService from "../services/invoiceService";
import {
  CURRENCIES,
  computeInvoiceTotals,
  toInputDate,
} from "../utils/invoiceHelpers";
import InvoicePartiesSection from "../components/InvoicePartiesSection";
import InvoiceLineItems from "../components/InvoiceLineItems";
import InvoicePreviewStep from "../components/InvoicePreviewStep";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";

function getTodayIso() {
  return new Date().toISOString().split("T")[0];
}

function getDefaultDueIso() {
  const d = new Date();
  d.setDate(d.getDate() + 15);
  return d.toISOString().split("T")[0];
}

function createEmptyParty(defaults = {}) {
  return {
    country: "India",
    dialCode: "+91",
    businessName: defaults.businessName || "",
    phone: defaults.phone || "",
    gstin: defaults.gstin || "",
    address: defaults.address || "",
    city: "",
    postalCode: "",
    state: "",
    email: defaults.email || "",
    pan: "",
    customFields: [],
  };
}

function createNewItem() {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: "",
    name: "",
    hsn: "",
    gstRate: 18,
    quantity: 1,
    rate: 0,
    unit: "Piece",
    description: "",
    imageUrl: "",
  };
}

const OPTIONAL_EXTRA_BUTTONS = [
  { key: "terms", label: "Add Terms & Conditions", icon: FileText },
  { key: "notes", label: "Add Notes", icon: StickyNote },
  { key: "attachments", label: "Add Attachments", icon: Paperclip },
  { key: "additionalInfo", label: "Add Additional Info", icon: Info },
  { key: "contactDetails", label: "Add Contact Details", icon: Phone },
];

function InvoiceStepper({ step, onStepChange }) {
  return (
    <div className="invoice-stepper" role="tablist" aria-label="Invoice steps">
      <button
        type="button"
        className={`stepper-item ${step === 1 ? "active" : ""}`}
        onClick={() => onStepChange(1)}
      >
        <span className="stepper-num">1</span>
        <span>Add Invoice Details</span>
      </button>

      <ChevronRight size={16} className="stepper-sep" />

      <button
        type="button"
        className={`stepper-item ${step === 2 ? "active" : ""}`}
        onClick={() => onStepChange(2)}
      >
        <span className="stepper-num">2</span>
        <span>Design &amp; Share (optional)</span>
      </button>
    </div>
  );
}

function mapEditItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return [createNewItem()];
  }
  return rawItems.map((item, idx) => ({
    id: `item-edit-${idx}-${Date.now()}`,
    productId: item.productId || "",
    name: item.productName || item.name || "",
    hsn: item.hsnSac || item.hsn || "",
    gstRate: item.gstRate ?? 18,
    quantity: item.quantity ?? 1,
    rate: item.unitPrice ?? item.rate ?? 0,
    unit: item.unit || "Piece",
    description: item.description || "",
    imageUrl: "",
  }));
}

function CreateInvoice() {
  const { user } = useAuth();
  const { state } = useLocation();
  const editInvoice = state?.editInvoice || null;

  const [savedClients, setSavedClients] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("Invoice");
  const [editingTitle, setEditingTitle] = useState(false);

  const [editingInvoiceId, setEditingInvoiceId] = useState(
    editInvoice?._id || null
  );
  const [invoiceNo, setInvoiceNo] = useState(
    editInvoice?.invoiceNumber || "Auto-generated on save"
  );
  const [invoiceDate, setInvoiceDate] = useState(
    () => toInputDate(editInvoice?.invoiceDate) || getTodayIso()
  );
  const [showDueDate, setShowDueDate] = useState(true);
  const [dueDate, setDueDate] = useState(
    () => toInputDate(editInvoice?.dueDate) || getDefaultDueIso()
  );
  const [headerCustomFields, setHeaderCustomFields] = useState([]);
  const [logoUrl, setLogoUrl] = useState(
    editInvoice?.businessProfile?.logo || ""
  );

  const [selectedClientId, setSelectedClientId] = useState(() => {
    if (!editInvoice?.clientId) return "";
    return typeof editInvoice.clientId === "object"
      ? editInvoice.clientId._id
      : editInvoice.clientId;
  });

  const [sender, setSender] = useState(() =>
    editInvoice?.businessProfile
      ? createEmptyParty(editInvoice.businessProfile)
      : createEmptyParty({
          businessName: user?.businessName || "",
          phone: user?.phone || "",
          address: user?.address || "",
          email: user?.email || "",
        })
  );

  const [client, setClient] = useState(() =>
    editInvoice?.clientDetails
      ? createEmptyParty({
          businessName:
            editInvoice.clientDetails.companyName ||
            editInvoice.clientDetails.clientName ||
            "",
          phone: editInvoice.clientDetails.phone || "",
          gstin: editInvoice.clientDetails.gstin || "",
          address: editInvoice.clientDetails.address || "",
          email: editInvoice.clientDetails.email || "",
        })
      : createEmptyParty()
  );

  const [showShipping, setShowShipping] = useState(false);
  const [shippingFrom, setShippingFrom] = useState("");
  const [shippingTo, setShippingTo] = useState("");

  const [currency, setCurrency] = useState("INR");
  const [gstEnabled, setGstEnabled] = useState(true);
  const [gstMode, setGstMode] = useState(
    editInvoice?.taxType === "IGST" ? "IGST" : "CGST_SGST"
  );
  const [showGstPanel, setShowGstPanel] = useState(false);
  const [showColumnsPanel, setShowColumnsPanel] = useState(false);
  const [showHsnColumn, setShowHsnColumn] = useState(true);

  const [items, setItems] = useState(() => mapEditItems(editInvoice?.items));
  const [discountType, setDiscountType] = useState(
    editInvoice?.discount?.type || "fixed"
  );
  const [discountValue, setDiscountValue] = useState(
    editInvoice?.discount?.value ?? 0
  );
  const [summarizeQuantity, setSummarizeQuantity] = useState(false);
  const [summaryCustomFields, setSummaryCustomFields] = useState([]);
  const [signatureName, setSignatureName] = useState("");

  const [openExtras, setOpenExtras] = useState(() => {
    const keys = [];
    if (editInvoice?.notes) keys.push("notes");
    if (editInvoice?.paymentTerms) keys.push("terms");
    return keys;
  });
  const [extras, setExtras] = useState({
    terms: editInvoice?.paymentTerms || "",
    notes: editInvoice?.notes || "",
    attachments: "",
    additionalInfo: "",
    contactDetails: "",
  });

  const [savedBackendInvoice, setSavedBackendInvoice] = useState(null);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      clientService.getClients(),
      productService.getProducts(),
      settingsService.getSettings(),
    ])
      .then(([clientsRes, productsRes, settingsRes]) => {
        if (!active) return;

        const clientList = clientsRes.clients || [];
        const productList = (productsRes.products || []).filter(
          (p) => p.isActive !== false
        );
        const srvSettings = settingsRes.settings || {};

        setSavedClients(clientList);
        setCatalogProducts(productList);

        if (!editInvoice) {
          const bp = srvSettings.businessProfile || {};
          setSender((prev) => ({
            ...prev,
            businessName: bp.businessName || prev.businessName,
            email: bp.email || prev.email,
            phone: bp.phone || prev.phone,
            address: bp.address || prev.address,
            gstin: bp.gstin || prev.gstin,
          }));
          if (bp.logo) setLogoUrl(bp.logo);

          const ts = srvSettings.taxSettings || {};
          setGstEnabled(ts.enabled !== false);
          setGstMode(ts.taxType === "IGST" ? "IGST" : "CGST_SGST");

          if (srvSettings.paymentPreferences?.paymentTerms) {
            setExtras((prev) => ({
              ...prev,
              terms: srvSettings.paymentPreferences.paymentTerms,
            }));
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load clients, products, or settings.");
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });

    return () => {
      active = false;
    };
  }, [editInvoice]);

  const totals = computeInvoiceTotals(items, {
    gstEnabled,
    taxType: gstMode === "IGST" ? "IGST" : "GST",
    discountType,
    discountValue,
  });

  const handleSelectSavedClient = (clientId) => {
    setSelectedClientId(clientId);
    const found = savedClients.find((c) => c._id === clientId);
    if (!found) {
      setClient(createEmptyParty());
      return;
    }

    setClient((prev) => ({
      ...prev,
      businessName: found.companyName || found.clientName || "",
      email: found.email || "",
      phone: found.phone || "",
      gstin: found.gstin || "",
      address: found.address || "",
    }));
  };

  const handleSelectProduct = (lineId, productId) => {
    if (!productId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === lineId ? { ...item, productId: "" } : item
        )
      );
      return;
    }

    const found = catalogProducts.find((p) => p._id === productId);
    if (!found) return;

    setItems((prev) =>
      prev.map((item) =>
        item.id === lineId
          ? {
              ...item,
              productId: found._id,
              name: found.name,
              description: found.description || "",
              unit: found.unit || "Piece",
              rate: found.price,
              hsn: found.hsnSac || "",
              gstRate: found.gstRate ?? 0,
            }
          : item
      )
    );
  };

  const handleLogoUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleDuplicateItem = (itemToCopy) => {
    const copy = {
      ...itemToCopy,
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setItems((prev) => [...prev, copy]);
  };

  const handleRemoveItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleExtraSection = (key) => {
    setOpenExtras((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const previewInvoice = savedBackendInvoice || {
    title,
    invoiceNo,
    invoiceDate,
    dueDate: showDueDate ? dueDate : "",
    logoUrl,
    currency,
    sender,
    client,
    gstEnabled,
    taxType: gstMode === "IGST" ? "IGST" : "GST",
    items,
    totals,
    notes: extras.notes,
    terms: extras.terms,
    paymentTerms: extras.terms,
    signatureName,
  };

  const handleSaveAndContinue = async (e) => {
    e.preventDefault();
    setError("");
    setSavedMessage("");

    if (!selectedClientId) {
      setError("Please select a saved client from Client's Details.");
      return;
    }

    if (!invoiceDate || !dueDate) {
      setError("Invoice Date and Due Date are required.");
      return;
    }

    const mappedItems = items.map((item) =>
      item.productId
        ? {
            productId: item.productId,
            quantity: Number(item.quantity),
          }
        : {
            productName: item.name.trim(),
            description: item.description || "",
            quantity: Number(item.quantity),
            unit: item.unit || "Piece",
            unitPrice: Number(item.rate),
            hsnSac: item.hsn || "",
            gstRate: gstEnabled ? Number(item.gstRate ?? 0) : 0,
          }
    );

    if (
      mappedItems.some(
        (it) =>
          !Number.isFinite(it.quantity) ||
          it.quantity <= 0 ||
          (!it.productId && (!it.productName || !Number.isFinite(it.unitPrice)))
      )
    ) {
      setError(
        "Each invoice line must have a valid quantity, item name, and price."
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clientId: selectedClientId,
        items: mappedItems,
        discount: {
          type: discountType === "percentage" ? "percentage" : "fixed",
          value: Number(discountValue) || 0,
        },
        invoiceDate,
        dueDate,
        notes: extras.notes,
      };

      const res = editingInvoiceId
        ? await invoiceService.updateInvoice(editingInvoiceId, payload)
        : await invoiceService.createInvoice(payload);

      const backendInvoice = res.invoice;
      setEditingInvoiceId(backendInvoice._id);
      setInvoiceNo(backendInvoice.invoiceNumber);
      setSavedBackendInvoice({
        ...backendInvoice,
        title,
        currency,
        signatureName,
      });

      setSavedMessage(
        `Invoice ${backendInvoice.invoiceNumber} saved to MongoDB as ${backendInvoice.status}!`
      );
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message || "Unable to save invoice.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return <LoadingState message="Loading clients, catalog, and settings..." />;
  }

  return (
    <div className="invoice-gen-page">
      <div className="invoice-gen-top">
        <h1>Invoice generator (add invoice details, customize and share)</h1>
        <InvoiceStepper step={step} onStepChange={setStep} />
      </div>

      {step === 2 ? (
        <InvoicePreviewStep
          invoice={previewInvoice}
          onBackToEdit={() => setStep(1)}
          savedMessage={savedMessage}
        />
      ) : (
        <form className="invoice-paper" onSubmit={handleSaveAndContinue} noValidate>
          <FeedbackBanner
            type="error"
            message={error}
            onDismiss={() => setError("")}
          />

          {/* IMAGE 1 SECTION: Header, Metadata + Logo, Your Details + Client's Details, Shipping + Controls */}
          <div className="inv-doc-title-row">
            {editingTitle ? (
              <div className="inv-title-edit">
                <input
                  type="text"
                  className="inv-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => setEditingTitle(false)}
                  autoFocus
                />
              </div>
            ) : (
              <button
                type="button"
                className="inv-doc-title-btn"
                onClick={() => setEditingTitle(true)}
              >
                <span>{title || "Invoice"}</span>
                <Pencil size={17} />
              </button>
            )}
          </div>

          <div className="inv-meta-logo-row">
            <div className="inv-meta-fields">
              <div className="inv-meta-field-row">
                <label htmlFor="inv-no">Invoice No</label>
                <input
                  id="inv-no"
                  type="text"
                  className="inv-underline-input"
                  value={invoiceNo}
                  readOnly
                  title="Invoice number is generated securely by the backend"
                />
              </div>

              <div className="inv-meta-field-row">
                <label htmlFor="inv-date">Invoice Date*</label>
                <input
                  id="inv-date"
                  type="date"
                  className="inv-underline-input"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  required
                />
              </div>

              {showDueDate ? (
                <div className="inv-meta-field-row">
                  <label htmlFor="inv-due">Due Date*</label>
                  <div className="inv-inline-removable">
                    <input
                      id="inv-due"
                      type="date"
                      className="inv-underline-input"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="inv-meta-action"
                  onClick={() => setShowDueDate(true)}
                >
                  <Plus size={14} />
                  <span>Add due date</span>
                </button>
              )}

              {headerCustomFields.map((cf, idx) => (
                <div className="inv-custom-row" key={idx}>
                  <input
                    type="text"
                    className="inv-input"
                    placeholder="Field name"
                    value={cf.label}
                    onChange={(e) =>
                      setHeaderCustomFields((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        )
                      )
                    }
                  />
                  <input
                    type="text"
                    className="inv-input"
                    placeholder="Value"
                    value={cf.value}
                    onChange={(e) =>
                      setHeaderCustomFields((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, value: e.target.value } : item
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    className="inv-mini-remove"
                    onClick={() =>
                      setHeaderCustomFields((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                className="inv-text-action"
                onClick={() =>
                  setHeaderCustomFields((prev) => [
                    ...prev,
                    { label: "", value: "" },
                  ])
                }
              >
                <Plus size={14} />
                <span>Add Custom Fields</span>
              </button>
            </div>

            <div className="inv-logo-box-wrap">
              {logoUrl ? (
                <div className="inv-logo-preview">
                  <img src={logoUrl} alt="Business logo" />
                  <button
                    type="button"
                    className="inv-mini-remove"
                    onClick={() => setLogoUrl("")}
                  >
                    Remove Logo
                  </button>
                </div>
              ) : (
                <label className="inv-logo-dropzone">
                  <ImagePlus size={24} />
                  <strong>Add Business Logo</strong>
                  <span>Resolution up to 1080x1080px. PNG or JPEG file.</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    hidden
                    onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          </div>

          <InvoicePartiesSection
            sender={sender}
            client={client}
            savedClients={savedClients}
            selectedClientId={selectedClientId}
            onSelectSavedClient={handleSelectSavedClient}
            onSenderChange={setSender}
            onClientChange={setClient}
          />

          <div className="inv-shipping-controls">
            <label className="inv-checkbox-row">
              <input
                type="checkbox"
                checked={showShipping}
                onChange={(e) => setShowShipping(e.target.checked)}
              />
              <span>Add Shipping Details</span>
            </label>

            {showShipping && (
              <div className="parties-grid inv-shipping-grid">
                <input
                  type="text"
                  className="inv-input"
                  placeholder="Shipped From (Warehouse / Address)"
                  value={shippingFrom}
                  onChange={(e) => setShippingFrom(e.target.value)}
                />
                <input
                  type="text"
                  className="inv-input"
                  placeholder="Shipped To (Delivery Address)"
                  value={shippingTo}
                  onChange={(e) => setShippingTo(e.target.value)}
                />
              </div>
            )}

            <div className="inv-controls-bar">
              <button
                type="button"
                className="inv-control-btn"
                onClick={() => setShowGstPanel((prev) => !prev)}
              >
                <Percent size={15} />
                <span>Edit GST</span>
              </button>

              <div className="inv-currency-control">
                <label htmlFor="inv-currency">Currency*</label>
                <select
                  id="inv-currency"
                  className="inv-input"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {Object.values(CURRENCIES).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="inv-control-btn"
                onClick={() => setShowColumnsPanel((prev) => !prev)}
              >
                <Columns3 size={15} />
                <span>Edit Columns/Formulas</span>
              </button>
            </div>

            {showGstPanel && (
              <div className="inv-inline-config-panel">
                <label className="inv-checkbox-row">
                  <input
                    type="checkbox"
                    checked={gstEnabled}
                    onChange={(e) => setGstEnabled(e.target.checked)}
                  />
                  <span>Enable GST Calculation (configured in Settings)</span>
                </label>

                {gstEnabled && (
                  <div className="inv-gst-mode-group">
                    <label>
                      <input
                        type="radio"
                        name="gstMode"
                        checked={gstMode === "CGST_SGST"}
                        onChange={() => setGstMode("CGST_SGST")}
                      />
                      <span>CGST + SGST (Intra-state)</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="gstMode"
                        checked={gstMode === "IGST"}
                        onChange={() => setGstMode("IGST")}
                      />
                      <span>IGST (Inter-state)</span>
                    </label>
                  </div>
                )}
              </div>
            )}

            {showColumnsPanel && (
              <div className="inv-inline-config-panel">
                <label className="inv-checkbox-row">
                  <input
                    type="checkbox"
                    checked={showHsnColumn}
                    onChange={(e) => setShowHsnColumn(e.target.checked)}
                  />
                  <span>Show HSN/SAC Column</span>
                </label>
              </div>
            )}
          </div>

          {/* IMAGE 2 SECTION: Line Items Table, Totals Summary, Total in Words, Signature, Extra Options, Save & Continue */}
          <InvoiceLineItems
            items={items}
            catalogProducts={catalogProducts}
            currency={currency}
            gstEnabled={gstEnabled}
            gstMode={gstMode}
            showHsnColumn={showHsnColumn}
            discountType={discountType}
            discountValue={discountValue}
            summarizeQuantity={summarizeQuantity}
            summaryCustomFields={summaryCustomFields}
            signatureName={signatureName}
            totals={totals}
            onSelectProduct={handleSelectProduct}
            onUpdateItem={handleUpdateItem}
            onAddItem={() => setItems((prev) => [...prev, createNewItem()])}
            onDuplicateItem={handleDuplicateItem}
            onRemoveItem={handleRemoveItem}
            onToggleGst={setGstEnabled}
            onDiscountChange={(type, val) => {
              setDiscountType(type);
              setDiscountValue(val);
            }}
            onToggleSummarizeQuantity={setSummarizeQuantity}
            onSummaryCustomFieldsChange={setSummaryCustomFields}
            onSignatureChange={setSignatureName}
          />

          {openExtras.length > 0 && (
            <div className="inv-open-extras">
              {openExtras.map((key) => {
                const meta = OPTIONAL_EXTRA_BUTTONS.find((b) => b.key === key);
                return (
                  <div className="inv-extra-editor" key={key}>
                    <div className="inv-extra-editor-head">
                      <span>{meta?.label.replace("Add ", "")}</span>
                      <button
                        type="button"
                        className="inv-mini-remove"
                        onClick={() => toggleExtraSection(key)}
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      className="inv-input"
                      placeholder={`Enter ${meta?.label
                        .replace("Add ", "")
                        .toLowerCase()}...`}
                      value={extras[key]}
                      onChange={(e) =>
                        setExtras((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="inv-extra-pills">
            {OPTIONAL_EXTRA_BUTTONS.map((btn) => {
              const Icon = btn.icon;
              const isOpen = openExtras.includes(btn.key);
              return (
                <button
                  key={btn.key}
                  type="button"
                  className={`inv-extra-pill ${isOpen ? "active" : ""}`}
                  onClick={() => toggleExtraSection(btn.key)}
                >
                  <Icon size={15} />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>

          <div className="inv-save-row">
            <button
              type="submit"
              className="btn-primary inv-save-btn"
              disabled={submitting}
            >
              {submitting
                ? "Saving Invoice..."
                : editingInvoiceId
                ? "Update & Continue"
                : "Save & Continue"}
            </button>
          </div>
        </form>
      )}

      <div className="invoice-gen-bottom-stepper">
        <InvoiceStepper step={step} onStepChange={setStep} />
      </div>
    </div>
  );
}

export default CreateInvoice;
