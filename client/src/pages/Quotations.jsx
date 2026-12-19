import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  ArrowRightLeft,
  Pencil,
  Trash2,
  Eye,
  X,
} from "lucide-react";
import * as quotationService from "../services/quotationService";
import * as clientService from "../services/clientService";
import * as productService from "../services/productService";
import {
  computeInvoiceTotals,
  formatDateShort,
  formatMoney,
  toInputDate,
} from "../utils/invoiceHelpers";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";
import ConfirmDialog from "../components/ConfirmDialog";

const STATUS_FILTERS = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Accepted", value: "accepted" },
  { label: "Rejected", value: "rejected" },
  { label: "Expired", value: "expired" },
  { label: "Cancelled", value: "cancelled" },
];

const STATUS_TRANSITIONS = {
  draft: ["sent", "accepted", "rejected", "expired", "cancelled"],
  sent: ["accepted", "rejected", "expired", "cancelled"],
  accepted: ["cancelled"],
  rejected: [],
  expired: [],
  cancelled: [],
};

function createEmptyItem() {
  return {
    id: `q-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: "",
    name: "",
    quantity: 1,
    price: 0,
    gstRate: 18,
    hsnSac: "",
    unit: "Piece",
    description: "",
  };
}

function getDefaultValidUntil() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().split("T")[0];
}

function Quotations() {
  const navigate = useNavigate();

  const [quotations, setQuotations] = useState([]);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [convertingId, setConvertingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => ({
    clientId: "",
    quotationDate: new Date().toISOString().split("T")[0],
    validUntil: getDefaultValidUntil(),
    taxType: "GST",
    discountType: "fixed",
    discountValue: 0,
    notes: "",
    termsAndConditions: "",
    items: [createEmptyItem()],
  }));

  const [viewingQuote, setViewingQuote] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      quotationService.getQuotations(),
      clientService.getClients(),
      productService.getProducts(),
    ])
      .then(([quotesRes, clientsRes, productsRes]) => {
        if (!active) return;
        setQuotations(quotesRes.quotations || []);
        setClients(clientsRes.clients || []);
        setProducts(
          (productsRes.products || []).filter((p) => p.isActive !== false)
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load quotations.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      clientId: "",
      quotationDate: new Date().toISOString().split("T")[0],
      validUntil: getDefaultValidUntil(),
      taxType: "GST",
      discountType: "fixed",
      discountValue: 0,
      notes: "",
      termsAndConditions: "",
      items: [createEmptyItem()],
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (quote) => {
    const cid =
      typeof quote.clientId === "object" ? quote.clientId?._id : quote.clientId;
    setEditingId(quote._id);
    setForm({
      clientId: cid || "",
      quotationDate:
        toInputDate(quote.quotationDate) ||
        new Date().toISOString().split("T")[0],
      validUntil: toInputDate(quote.validUntil) || getDefaultValidUntil(),
      taxType: quote.taxType || "GST",
      discountType: quote.discountType || "fixed",
      discountValue: quote.discountValue ?? 0,
      notes: quote.notes || "",
      termsAndConditions: quote.termsAndConditions || "",
      items: (quote.items || []).map((it, idx) => ({
        id: `q-edit-${idx}-${Date.now()}`,
        productId: it.productId || "",
        name: it.name || "",
        quantity: it.quantity ?? 1,
        price: it.price ?? 0,
        gstRate: it.gstRate ?? 0,
        hsnSac: it.hsnSac || "",
        unit: it.unit || "Piece",
        description: it.description || "",
      })),
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSelectProduct = (lineId, productId) => {
    if (!productId) {
      setForm((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === lineId ? { ...it, productId: "" } : it
        ),
      }));
      return;
    }

    const found = products.find((p) => p._id === productId);
    if (!found) return;

    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === lineId
          ? {
              ...it,
              productId: found._id,
              name: found.name,
              price: found.price,
              gstRate: found.gstRate ?? 0,
              hsnSac: found.hsnSac || "",
              unit: found.unit || "Piece",
              description: found.description || "",
            }
          : it
      ),
    }));
  };

  const updateLineItem = (lineId, key, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === lineId ? { ...it, [key]: value } : it
      ),
    }));
  };

  const liveTotals = useMemo(
    () =>
      computeInvoiceTotals(
        form.items.map((it) => ({ ...it, rate: it.price })),
        {
          gstEnabled: true,
          taxType: form.taxType,
          discountType: form.discountType,
          discountValue: form.discountValue,
        }
      ),
    [form.items, form.taxType, form.discountType, form.discountValue]
  );

  const handleSaveQuotation = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.clientId) {
      setError("Please select a client.");
      return;
    }
    if (!form.validUntil) {
      setError("Valid Until date is required.");
      return;
    }

    const mappedItems = form.items.map((it) =>
      it.productId
        ? { productId: it.productId, quantity: Number(it.quantity) }
        : {
            name: it.name.trim(),
            description: it.description || "",
            quantity: Number(it.quantity),
            unit: it.unit || "Piece",
            price: Number(it.price),
            hsnSac: it.hsnSac || "",
            gstRate: Number(it.gstRate ?? 0),
          }
    );

    if (
      mappedItems.some(
        (it) =>
          !Number.isFinite(it.quantity) ||
          it.quantity <= 0 ||
          (!it.productId && (!it.name || !Number.isFinite(it.price)))
      )
    ) {
      setError("Each quotation item needs a valid quantity, name, and price.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clientId: form.clientId,
        quotationDate: form.quotationDate,
        validUntil: form.validUntil,
        taxType: form.taxType,
        discountType: form.discountType,
        discountValue: Number(form.discountValue) || 0,
        notes: form.notes,
        termsAndConditions: form.termsAndConditions,
        items: mappedItems,
      };

      if (editingId) {
        const res = await quotationService.updateQuotation(editingId, payload);
        setQuotations((prev) =>
          prev.map((q) => (q._id === editingId ? res.quotation : q))
        );
        setSuccess(
          `Quotation ${res.quotation.quotationNumber} updated successfully.`
        );
      } else {
        const res = await quotationService.createQuotation(payload);
        setQuotations((prev) => [res.quotation, ...prev]);
        setSuccess(
          `Quotation ${res.quotation.quotationNumber} created successfully.`
        );
      }

      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      setError(err.message || "Unable to save quotation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (quoteId, nextStatus) => {
    if (!nextStatus) return;
    setError("");
    setSuccess("");
    try {
      const res = await quotationService.updateQuotationStatus(
        quoteId,
        nextStatus
      );
      setQuotations((prev) =>
        prev.map((q) => (q._id === quoteId ? res.quotation : q))
      );
      if (viewingQuote?._id === quoteId) {
        setViewingQuote(res.quotation);
      }
      setSuccess(
        `Quotation ${res.quotation.quotationNumber} marked as ${res.quotation.status}.`
      );
    } catch (err) {
      setError(err.message || "Unable to update quotation status.");
    }
  };

  const handleConvert = async (quote) => {
    setError("");
    setSuccess("");
    setConvertingId(quote._id);
    try {
      const res = await quotationService.convertQuotationToInvoice(quote._id);
      const refreshed = await quotationService.getQuotations();
      setQuotations(refreshed.quotations || []);

      if (viewingQuote?._id === quote._id) {
        setViewingQuote(
          (refreshed.quotations || []).find((q) => q._id === quote._id) ||
            res.quotation
        );
      }

      setSuccess(
        `Converted ${quote.quotationNumber} into draft invoice ${res.invoice?.invoiceNumber}!`
      );
    } catch (err) {
      setError(err.message || "Unable to convert quotation to invoice.");
    } finally {
      setConvertingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await quotationService.deleteQuotation(deleteTarget._id);
      setQuotations((prev) => prev.filter((q) => q._id !== deleteTarget._id));
      if (viewingQuote?._id === deleteTarget._id) {
        setViewingQuote(null);
      }
      setSuccess(`Deleted draft quotation ${deleteTarget.quotationNumber}.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Unable to delete quotation.");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return quotations.filter((q) => {
      if (statusFilter !== "all" && q.status !== statusFilter) return false;
      if (!term) return true;
      const num = (q.quotationNumber || "").toLowerCase();
      const cname = (q.clientDetails?.clientName || "").toLowerCase();
      const comp = (q.clientDetails?.companyName || "").toLowerCase();
      return num.includes(term) || cname.includes(term) || comp.includes(term);
    });
  }, [quotations, search, statusFilter]);

  return (
    <div className="module-page">
      <div className="module-toolbar">
        <div className="module-toolbar-left">
          <div className="module-search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search quotations by number or client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="module-filter-tabs">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st.value}
                type="button"
                className={`module-tab-btn ${
                  statusFilter === st.value ? "active" : ""
                }`}
                onClick={() => setStatusFilter(st.value)}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          <span>{showForm ? "Cancel" : "New Quotation"}</span>
        </button>
      </div>

      <FeedbackBanner
        type="success"
        message={success}
        onDismiss={() => setSuccess("")}
      />
      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError("")}
      />

      {showForm && (
        <form
          className="module-card module-inline-form"
          onSubmit={handleSaveQuotation}
        >
          <div className="module-card-head">
            <h3>{editingId ? "Edit Quotation" : "Create Quotation"}</h3>
            <span>Est. Total: {formatMoney(liveTotals.grandTotal)}</span>
          </div>

          <div className="module-form-grid">
            <select
              value={form.clientId}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, clientId: e.target.value }))
              }
              required
            >
              <option value="">Select Client *</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.clientName}
                  {c.companyName ? ` (${c.companyName})` : ""}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={form.quotationDate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, quotationDate: e.target.value }))
              }
              title="Quotation Date"
            />

            <input
              type="date"
              value={form.validUntil}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, validUntil: e.target.value }))
              }
              title="Valid Until Date"
              required
            />

            <select
              value={form.taxType}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, taxType: e.target.value }))
              }
            >
              <option value="GST">GST (CGST + SGST)</option>
              <option value="IGST">IGST</option>
            </select>

            <select
              value={form.discountType}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, discountType: e.target.value }))
              }
            >
              <option value="fixed">Fixed Discount (₹)</option>
              <option value="percentage">Percentage Discount (%)</option>
            </select>

            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Discount Value"
              value={form.discountValue}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, discountValue: e.target.value }))
              }
            />
          </div>

          <div className="module-subitems-stack">
            {form.items.map((it, idx) => (
              <div className="module-subitem-row" key={it.id}>
                <select
                  value={it.productId}
                  onChange={(e) => handleSelectProduct(it.id, e.target.value)}
                >
                  <option value="">Manual Item #{idx + 1}</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({formatMoney(p.price)})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Item Name *"
                  value={it.name}
                  readOnly={Boolean(it.productId)}
                  onChange={(e) => updateLineItem(it.id, "name", e.target.value)}
                  required
                />
                <input
                  type="number"
                  min="0.001"
                  step="any"
                  placeholder="Qty *"
                  value={it.quantity}
                  onChange={(e) =>
                    updateLineItem(it.id, "quantity", e.target.value)
                  }
                  required
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Price *"
                  value={it.price}
                  readOnly={Boolean(it.productId)}
                  onChange={(e) =>
                    updateLineItem(it.id, "price", e.target.value)
                  }
                  required
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="GST %"
                  value={it.gstRate}
                  readOnly={Boolean(it.productId)}
                  onChange={(e) =>
                    updateLineItem(it.id, "gstRate", e.target.value)
                  }
                />
                {form.items.length > 1 && (
                  <button
                    type="button"
                    className="module-icon-btn danger"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        items: prev.items.filter((row) => row.id !== it.id),
                      }))
                    }
                    aria-label="Remove item"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              className="inv-text-action"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  items: [...prev.items, createEmptyItem()],
                }))
              }
            >
              <Plus size={14} />
              <span>Add Item Line</span>
            </button>
          </div>

          <div className="module-form-grid">
            <input
              type="text"
              placeholder="Notes (optional)"
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
            />
            <input
              type="text"
              placeholder="Terms & Conditions (optional)"
              value={form.termsAndConditions}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  termsAndConditions: e.target.value,
                }))
              }
            />
          </div>

          <div className="module-form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                ? "Update Quotation"
                : "Save Quotation"}
            </button>
          </div>
        </form>
      )}

      <div className="module-card module-table-card">
        {loading ? (
          <LoadingState message="Loading quotations..." />
        ) : (
          <div className="table-scroll">
            <table className="module-table">
              <thead>
                <tr>
                  <th>Quotation No</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Valid Until</th>
                  <th>Grand Total</th>
                  <th>Status</th>
                  <th>Invoice Ref</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((q) => {
                  const transitions = q.convertedInvoiceId
                    ? []
                    : STATUS_TRANSITIONS[q.status] || [];
                  const canEdit =
                    !q.convertedInvoiceId &&
                    ["draft", "sent"].includes(q.status);
                  const canConvert =
                    q.status === "accepted" && !q.convertedInvoiceId;
                  const canDelete =
                    q.status === "draft" && !q.convertedInvoiceId;

                  const linkedInvoiceNo =
                    typeof q.convertedInvoiceId === "object"
                      ? q.convertedInvoiceId?.invoiceNumber
                      : null;

                  return (
                    <tr key={q._id}>
                      <td>
                        <strong>{q.quotationNumber}</strong>
                      </td>
                      <td>
                        {q.clientDetails?.companyName ||
                          q.clientDetails?.clientName ||
                          "Client"}
                      </td>
                      <td>{formatDateShort(q.quotationDate)}</td>
                      <td>{formatDateShort(q.validUntil)}</td>
                      <td className="module-amount-cell">
                        {formatMoney(q.grandTotal)}
                      </td>
                      <td>
                        <div className="module-row-actions">
                          <span
                            className={`module-pill ${
                              q.status === "accepted"
                                ? "pill-accepted"
                                : q.status === "sent"
                                ? "pill-sent"
                                : q.status === "rejected" ||
                                  q.status === "expired" ||
                                  q.status === "cancelled"
                                ? "pill-overdue"
                                : "pill-draft"
                            }`}
                          >
                            {q.status}
                          </span>
                          {transitions.length > 0 && (
                            <select
                              className="module-select-pill"
                              value=""
                              onChange={(e) =>
                                handleStatusChange(q._id, e.target.value)
                              }
                              aria-label={`Change status for ${q.quotationNumber}`}
                            >
                              <option value="">Status...</option>
                              {transitions.map((nextSt) => (
                                <option key={nextSt} value={nextSt}>
                                  Mark {nextSt}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </td>
                      <td>
                        {linkedInvoiceNo ? (
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() => navigate("/invoices")}
                          >
                            {linkedInvoiceNo}
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <div className="module-row-actions">
                          <button
                            type="button"
                            className="module-icon-btn"
                            onClick={() => setViewingQuote(q)}
                            title="View quotation"
                            aria-label={`View ${q.quotationNumber}`}
                          >
                            <Eye size={15} />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              className="module-icon-btn"
                              onClick={() => openEditForm(q)}
                              title="Edit quotation"
                              aria-label={`Edit ${q.quotationNumber}`}
                            >
                              <Pencil size={15} />
                            </button>
                          )}
                          {canConvert && (
                            <button
                              type="button"
                              className="module-icon-btn"
                              disabled={convertingId === q._id}
                              onClick={() => handleConvert(q)}
                              title="Convert to Draft Invoice"
                            >
                              <ArrowRightLeft size={15} />
                              <span>
                                {convertingId === q._id
                                  ? "Converting..."
                                  : "Convert"}
                              </span>
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="module-icon-btn danger"
                              onClick={() => setDeleteTarget(q)}
                              aria-label={`Delete ${q.quotationNumber}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="module-empty-cell">
                      No quotations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewingQuote && (
        <div
          className="history-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Quotation details"
        >
          <div className="history-modal">
            <div className="history-modal-head">
              <div>
                <span className="inv-preview-badge">{viewingQuote.status}</span>
                <h3>Quotation {viewingQuote.quotationNumber}</h3>
              </div>
              <button
                type="button"
                className="inv-icon-btn"
                onClick={() => setViewingQuote(null)}
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="history-modal-meta">
              <div>
                <span>Client</span>
                <strong>
                  {viewingQuote.clientDetails?.companyName ||
                    viewingQuote.clientDetails?.clientName}
                </strong>
              </div>
              <div>
                <span>Quotation Date</span>
                <strong>{formatDateShort(viewingQuote.quotationDate)}</strong>
              </div>
              <div>
                <span>Valid Until</span>
                <strong>{formatDateShort(viewingQuote.validUntil)}</strong>
              </div>
              <div>
                <span>Converted Invoice</span>
                <strong>
                  {viewingQuote.convertedInvoiceId?.invoiceNumber ||
                    "Not converted"}
                </strong>
              </div>
            </div>

            <div className="table-scroll">
              <table className="inv-preview-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Tax</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(viewingQuote.items || []).map((it, idx) => (
                    <tr key={`${it.name}-${idx}`}>
                      <td>{it.name}</td>
                      <td>{it.quantity}</td>
                      <td>{formatMoney(it.price)}</td>
                      <td>{formatMoney(it.taxAmount)}</td>
                      <td>
                        <strong>{formatMoney(it.lineTotal)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="history-modal-footer">
              <div className="history-modal-total">
                <span>Grand Total:</span>
                <strong>{formatMoney(viewingQuote.grandTotal)}</strong>
              </div>

              <div className="history-modal-buttons">
                {viewingQuote.status === "accepted" &&
                  !viewingQuote.convertedInvoiceId && (
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={convertingId === viewingQuote._id}
                      onClick={() => handleConvert(viewingQuote)}
                    >
                      <ArrowRightLeft size={15} />
                      <span>
                        {convertingId === viewingQuote._id
                          ? "Converting..."
                          : "Convert to Invoice"}
                      </span>
                    </button>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Draft Quotation"
        message={`Are you sure you want to delete draft quotation "${deleteTarget?.quotationNumber}"?`}
        confirmLabel="Delete Quotation"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default Quotations;
