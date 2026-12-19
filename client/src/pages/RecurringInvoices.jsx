import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pause,
  Play,
  Trash2,
  X,
  RefreshCw,
  FilePlus2,
  CheckCircle2,
  Ban,
  Pencil,
} from "lucide-react";
import * as recurringInvoiceService from "../services/recurringInvoiceService";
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

const FREQUENCIES = [
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Quarterly", value: "quarterly" },
  { label: "Half-Yearly", value: "half-yearly" },
  { label: "Yearly", value: "yearly" },
];

const VIEW_TABS = [
  { label: "All", value: "all" },
  { label: "Upcoming", value: "upcoming" },
  { label: "Active", value: "active" },
  { label: "Paused", value: "paused" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

function createEmptyItem() {
  return {
    id: `r-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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

function RecurringInvoices() {
  const [schedules, setSchedules] = useState([]);
  const [upcomingList, setUpcomingList] = useState([]);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [generatingId, setGeneratingId] = useState(null);

  const [activeTab, setActiveTab] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => ({
    clientId: "",
    frequency: "monthly",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    maximumInvoices: "",
    taxType: "GST",
    discountType: "fixed",
    discountValue: 0,
    paymentTerms: "Net 15",
    notes: "",
    items: [createEmptyItem()],
  }));

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      recurringInvoiceService.getRecurringInvoices(),
      recurringInvoiceService.getUpcomingRecurringInvoices({ days: 30 }),
      clientService.getClients(),
      productService.getProducts(),
    ])
      .then(([allRes, upcomingRes, clientsRes, productsRes]) => {
        if (!active) return;
        setSchedules(allRes.recurringInvoices || []);
        setUpcomingList(upcomingRes.upcoming || []);
        setClients(clientsRes.clients || []);
        setProducts(
          (productsRes.products || []).filter((p) => p.isActive !== false)
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load recurring invoice schedules.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshSchedules = async () => {
    const [allRes, upcomingRes] = await Promise.all([
      recurringInvoiceService.getRecurringInvoices(),
      recurringInvoiceService.getUpcomingRecurringInvoices({ days: 30 }),
    ]);
    setSchedules(allRes.recurringInvoices || []);
    setUpcomingList(upcomingRes.upcoming || []);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      clientId: "",
      frequency: "monthly",
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
      maximumInvoices: "",
      taxType: "GST",
      discountType: "fixed",
      discountValue: 0,
      paymentTerms: "Net 15",
      notes: "",
      items: [createEmptyItem()],
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (rec) => {
    const cid =
      typeof rec.clientId === "object" ? rec.clientId?._id : rec.clientId;
    setEditingId(rec._id);
    setForm({
      clientId: cid || "",
      frequency: rec.frequency || "monthly",
      startDate: toInputDate(rec.startDate),
      endDate: toInputDate(rec.endDate),
      maximumInvoices: rec.maximumInvoices ?? "",
      taxType: rec.taxType || "GST",
      discountType: rec.discountType || "fixed",
      discountValue: rec.discountValue ?? 0,
      paymentTerms: rec.paymentTerms || "",
      notes: rec.notes || "",
      items: (rec.items || []).map((it, idx) => ({
        id: `r-edit-${idx}-${Date.now()}`,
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

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.clientId) {
      setError("Please select a client.");
      return;
    }
    if (!form.startDate) {
      setError("Start date is required.");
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
      setError("Each recurring item needs a valid quantity, name, and price.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clientId: form.clientId,
        frequency: form.frequency,
        startDate: form.startDate,
        endDate: form.endDate || null,
        maximumInvoices: form.maximumInvoices
          ? Number(form.maximumInvoices)
          : null,
        taxType: form.taxType,
        discountType: form.discountType,
        discountValue: Number(form.discountValue) || 0,
        paymentTerms: form.paymentTerms,
        notes: form.notes,
        items: mappedItems,
      };

      if (editingId) {
        const res = await recurringInvoiceService.updateRecurringInvoice(
          editingId,
          payload
        );
        setSuccess(
          `Updated schedule ${res.recurringInvoice.recurringInvoiceNumber}.`
        );
      } else {
        const res = await recurringInvoiceService.createRecurringInvoice(
          payload
        );
        setSuccess(
          `Created recurring schedule ${res.recurringInvoice.recurringInvoiceNumber}.`
        );
      }

      await refreshSchedules();
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      setError(err.message || "Unable to save recurring invoice schedule.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (rec, nextStatus) => {
    setError("");
    setSuccess("");
    try {
      await recurringInvoiceService.updateRecurringInvoiceStatus(
        rec._id,
        nextStatus
      );
      await refreshSchedules();
      setSuccess(
        `Schedule ${rec.recurringInvoiceNumber} updated to ${nextStatus}.`
      );
    } catch (err) {
      setError(err.message || "Unable to update schedule status.");
    }
  };

  const handleGenerateNow = async (rec) => {
    setError("");
    setSuccess("");
    setGeneratingId(rec._id);
    try {
      const res = await recurringInvoiceService.generateInvoiceFromRecurring(
        rec._id
      );
      await refreshSchedules();
      setSuccess(
        `Generated draft invoice ${res.invoice?.invoiceNumber} from ${rec.recurringInvoiceNumber}!`
      );
    } catch (err) {
      setError(err.message || "Unable to generate invoice from schedule.");
    } finally {
      setGeneratingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await recurringInvoiceService.deleteRecurringInvoice(deleteTarget._id);
      await refreshSchedules();
      setSuccess(
        `Deleted recurring schedule ${deleteTarget.recurringInvoiceNumber}.`
      );
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Unable to delete recurring configuration.");
    } finally {
      setDeleting(false);
    }
  };

  const activeTotal = schedules
    .filter((s) => s.status === "active")
    .reduce((sum, s) => sum + Number(s.grandTotal || 0), 0);

  const visibleRows = useMemo(() => {
    if (activeTab === "upcoming") return upcomingList;
    if (activeTab === "all") return schedules;
    return schedules.filter((s) => s.status === activeTab);
  }, [schedules, upcomingList, activeTab]);

  return (
    <div className="module-page">
      <div className="module-toolbar">
        <div className="module-toolbar-left">
          <div className="module-inline-stat">
            <RefreshCw size={18} />
            <span>
              Active Recurring Volume: <strong>{formatMoney(activeTotal)}</strong>
            </span>
          </div>

          <div className="module-filter-tabs">
            {VIEW_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                className={`module-tab-btn ${
                  activeTab === tab.value ? "active" : ""
                }`}
                onClick={() => setActiveTab(tab.value)}
              >
                {tab.label}
                {tab.value === "upcoming" ? ` (${upcomingList.length})` : ""}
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
          <span>{showForm ? "Cancel" : "New Schedule"}</span>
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
          onSubmit={handleSaveSchedule}
        >
          <div className="module-card-head">
            <h3>
              {editingId
                ? "Edit Recurring Schedule"
                : "New Recurring Invoice Schedule"}
            </h3>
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

            <select
              value={form.frequency}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, frequency: e.target.value }))
              }
            >
              {FREQUENCIES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={form.startDate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, startDate: e.target.value }))
              }
              title="Start Date"
              required
            />

            <input
              type="date"
              value={form.endDate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, endDate: e.target.value }))
              }
              title="Optional End Date"
            />

            <input
              type="number"
              min="1"
              placeholder="Max Invoices (optional)"
              value={form.maximumInvoices}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  maximumInvoices: e.target.value,
                }))
              }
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

            <input
              type="text"
              placeholder="Payment Terms (e.g. Net 15)"
              value={form.paymentTerms}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, paymentTerms: e.target.value }))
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

          <input
            type="text"
            className="inv-input"
            placeholder="Notes (optional)"
            value={form.notes}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, notes: e.target.value }))
            }
          />

          <div className="module-form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                ? "Update Schedule"
                : "Create Schedule"}
            </button>
          </div>
        </form>
      )}

      <div className="module-card module-table-card">
        {loading ? (
          <LoadingState message="Loading recurring invoice schedules..." />
        ) : (
          <div className="table-scroll">
            <table className="module-table">
              <thead>
                <tr>
                  <th>Schedule No</th>
                  <th>Client</th>
                  <th>Frequency</th>
                  <th>Next Invoice</th>
                  <th>Generated</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((s) => {
                  const canEdit = ["active", "paused"].includes(s.status);
                  const canGenerate = s.status === "active" && s.isActive;
                  const canDelete = s.totalInvoicesGenerated === 0;

                  return (
                    <tr key={s._id}>
                      <td>
                        <strong>{s.recurringInvoiceNumber}</strong>
                      </td>
                      <td>
                        {s.clientDetails?.companyName ||
                          s.clientDetails?.clientName ||
                          "Client"}
                      </td>
                      <td style={{ textTransform: "capitalize" }}>
                        {s.frequency}
                      </td>
                      <td>
                        {s.nextInvoiceDate
                          ? formatDateShort(s.nextInvoiceDate)
                          : "—"}
                        {s.isDue && (
                          <span className="module-pill pill-overdue" style={{ marginLeft: 8 }}>
                            Due
                          </span>
                        )}
                      </td>
                      <td>
                        {s.totalInvoicesGenerated}
                        {s.maximumInvoices ? ` / ${s.maximumInvoices}` : ""}
                      </td>
                      <td className="module-amount-cell">
                        {formatMoney(s.grandTotal)}
                      </td>
                      <td>
                        <span
                          className={`module-pill ${
                            s.status === "active"
                              ? "pill-active"
                              : s.status === "completed"
                              ? "pill-sent"
                              : s.status === "cancelled"
                              ? "pill-overdue"
                              : "pill-paused"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td>
                        <div className="module-row-actions">
                          {canGenerate && (
                            <button
                              type="button"
                              className="module-icon-btn"
                              disabled={generatingId === s._id}
                              onClick={() => handleGenerateNow(s)}
                              title="Generate Invoice when due"
                            >
                              <FilePlus2 size={14} />
                              <span>
                                {generatingId === s._id
                                  ? "Generating..."
                                  : "Generate"}
                              </span>
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              className="module-icon-btn"
                              onClick={() => openEditForm(s)}
                              title="Edit schedule"
                              aria-label={`Edit ${s.recurringInvoiceNumber}`}
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                          {s.status === "active" && (
                            <button
                              type="button"
                              className="module-icon-btn"
                              onClick={() => handleStatusChange(s, "paused")}
                              title="Pause schedule"
                            >
                              <Pause size={14} />
                              <span>Pause</span>
                            </button>
                          )}
                          {s.status === "paused" && (
                            <button
                              type="button"
                              className="module-icon-btn"
                              onClick={() => handleStatusChange(s, "active")}
                              title="Resume schedule"
                            >
                              <Play size={14} />
                              <span>Resume</span>
                            </button>
                          )}
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                className="module-icon-btn"
                                onClick={() =>
                                  handleStatusChange(s, "completed")
                                }
                                title="Mark completed"
                                aria-label={`Complete ${s.recurringInvoiceNumber}`}
                              >
                                <CheckCircle2 size={14} />
                              </button>
                              <button
                                type="button"
                                className="module-icon-btn danger"
                                onClick={() =>
                                  handleStatusChange(s, "cancelled")
                                }
                                title="Cancel schedule"
                                aria-label={`Cancel ${s.recurringInvoiceNumber}`}
                              >
                                <Ban size={14} />
                              </button>
                            </>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="module-icon-btn danger"
                              onClick={() => setDeleteTarget(s)}
                              title="Delete unused schedule"
                              aria-label={`Delete ${s.recurringInvoiceNumber}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visibleRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="module-empty-cell">
                      No recurring invoice configurations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Recurring Schedule"
        message={`Are you sure you want to delete recurring configuration "${deleteTarget?.recurringInvoiceNumber}"?`}
        confirmLabel="Delete Schedule"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default RecurringInvoices;
