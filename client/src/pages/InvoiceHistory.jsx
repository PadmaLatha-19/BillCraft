import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Download,
  Plus,
  ChevronDown,
  FileText,
  Pencil,
  Trash2,
  Eye,
  X,
  Calendar,
} from "lucide-react";
import * as invoiceService from "../services/invoiceService";
import {
  formatDateShort,
  formatMoney,
  generateInvoicePdf,
  toInputDate,
} from "../utils/invoiceHelpers";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";
import ConfirmDialog from "../components/ConfirmDialog";

const STATUS_FILTERS = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Paid", value: "paid" },
  { label: "Partial", value: "partially_paid" },
  { label: "Overdue", value: "overdue" },
  { label: "Cancelled", value: "cancelled" },
];

function InvoiceHistory() {
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    invoiceService
      .getInvoices()
      .then((res) => {
        if (!active) return;
        setInvoices(res.invoices || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to fetch invoices.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return invoices.filter((inv) => {
      if (statusFilter !== "all" && inv.status !== statusFilter) {
        return false;
      }

      const invDate = toInputDate(inv.invoiceDate);
      if (dateFrom && invDate < dateFrom) return false;
      if (dateTo && invDate > dateTo) return false;

      if (!q) return true;
      const invoiceNo = (inv.invoiceNumber || "").toLowerCase();
      const clientName = (inv.clientDetails?.clientName || "").toLowerCase();
      const companyName = (inv.clientDetails?.companyName || "").toLowerCase();

      return (
        invoiceNo.includes(q) ||
        clientName.includes(q) ||
        companyName.includes(q)
      );
    });
  }, [invoices, searchQuery, statusFilter, dateFrom, dateTo]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await invoiceService.deleteInvoice(deleteTarget._id);
      setInvoices((prev) => prev.filter((inv) => inv._id !== deleteTarget._id));
      if (selectedInvoice?._id === deleteTarget._id) {
        setSelectedInvoice(null);
      }
      setNotice(`Deleted draft invoice ${deleteTarget.invoiceNumber}.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Unable to delete invoice.");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredInvoices.length === 0) {
      setNotice("No invoices available to export.");
      return;
    }

    const headers = [
      "Invoice No",
      "Client",
      "Invoice Date",
      "Due Date",
      "Grand Total",
      "Amount Paid",
      "Balance Due",
      "Status",
    ];
    const rows = filteredInvoices.map((inv) => [
      inv.invoiceNumber || "",
      `"${(
        inv.clientDetails?.companyName ||
        inv.clientDetails?.clientName ||
        ""
      ).replace(/"/g, '""')}"`,
      formatDateShort(inv.invoiceDate),
      formatDateShort(inv.dueDate),
      Number(inv.grandTotal || 0).toFixed(2),
      Number(inv.amountPaid || 0).toFixed(2),
      Number(inv.balanceDue || 0).toFixed(2),
      inv.status,
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "billcraft-invoice-history.csv";
    link.click();
    URL.revokeObjectURL(url);

    setNotice(`Exported ${filteredInvoices.length} invoice(s) to CSV.`);
  };

  return (
    <div className="history-page">
      <div className="history-toolbar">
        <div className="history-search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by invoice number or client..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search invoices"
          />
          {searchQuery && (
            <button
              type="button"
              className="inv-clear-cell"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="history-toolbar-actions">
          <label className="tracking-date-field">
            <Calendar size={14} />
            <span>From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
            />
          </label>

          <label className="tracking-date-field">
            <Calendar size={14} />
            <span>To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
            />
          </label>

          <button
            type="button"
            className="dash-outline-btn"
            onClick={handleExportCsv}
          >
            <Download size={16} />
            <span>Export</span>
          </button>

          <button
            type="button"
            className="dash-emerald-btn history-new-btn"
            onClick={() => navigate("/create-invoice")}
          >
            <Plus size={16} />
            <span>New Invoice</span>
            <ChevronDown size={15} className="history-btn-chevron" />
          </button>
        </div>
      </div>

      <div className="module-filter-tabs" role="tablist" aria-label="Invoice status filter">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st.value}
            type="button"
            role="tab"
            aria-selected={statusFilter === st.value}
            className={`module-tab-btn ${
              statusFilter === st.value ? "active" : ""
            }`}
            onClick={() => setStatusFilter(st.value)}
          >
            {st.label}
          </button>
        ))}
      </div>

      <FeedbackBanner
        type="success"
        message={notice}
        onDismiss={() => setNotice("")}
      />
      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError("")}
      />

      {loading ? (
        <LoadingState message="Loading invoices from MongoDB..." />
      ) : filteredInvoices.length === 0 ? (
        <div className="history-empty-card">
          <p>No invoices found.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate("/create-invoice")}
          >
            New Invoice
          </button>
        </div>
      ) : (
        <div className="dash-card history-table-card">
          <div className="table-scroll">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Invoice No</th>
                  <th>Client</th>
                  <th>Invoice Date</th>
                  <th>Due Date</th>
                  <th>Grand Total</th>
                  <th>Paid / Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((inv) => {
                  const isDraft = inv.status === "draft";
                  return (
                    <tr key={inv._id}>
                      <td>
                        <div className="history-inv-no">
                          <span className="history-inv-icon">
                            <FileText size={15} />
                          </span>
                          <strong>{inv.invoiceNumber}</strong>
                        </div>
                      </td>
                      <td>
                        <div className="history-client-cell">
                          <strong>
                            {inv.clientDetails?.companyName ||
                              inv.clientDetails?.clientName ||
                              "Client"}
                          </strong>
                          {inv.clientDetails?.email && (
                            <span>{inv.clientDetails.email}</span>
                          )}
                        </div>
                      </td>
                      <td>{formatDateShort(inv.invoiceDate)}</td>
                      <td>{formatDateShort(inv.dueDate)}</td>
                      <td className="history-total-cell">
                        {formatMoney(inv.grandTotal)}
                      </td>
                      <td>
                        <div className="history-client-cell">
                          <strong>Paid: {formatMoney(inv.amountPaid)}</strong>
                          <span>Due: {formatMoney(inv.balanceDue)}</span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`module-pill ${
                            inv.status === "paid"
                              ? "pill-accepted"
                              : inv.status === "overdue"
                              ? "pill-overdue"
                              : inv.status === "sent"
                              ? "pill-sent"
                              : "pill-draft"
                          }`}
                        >
                          {(inv.status || "draft").replace("_", " ")}
                        </span>
                      </td>
                      <td>
                        <div className="history-row-actions">
                          <button
                            type="button"
                            className="history-action-btn"
                            onClick={() => setSelectedInvoice(inv)}
                            title="View invoice"
                            aria-label={`View ${inv.invoiceNumber}`}
                          >
                            <Eye size={16} />
                          </button>
                          {isDraft && (
                            <button
                              type="button"
                              className="history-action-btn"
                              onClick={() =>
                                navigate("/create-invoice", {
                                  state: { editInvoice: inv },
                                })
                              }
                              title="Edit draft invoice"
                              aria-label={`Edit ${inv.invoiceNumber}`}
                            >
                              <Pencil size={16} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="history-action-btn"
                            onClick={() => generateInvoicePdf(inv)}
                            title="Download PDF"
                            aria-label={`Download ${inv.invoiceNumber} PDF`}
                          >
                            <Download size={16} />
                          </button>
                          {isDraft && (
                            <button
                              type="button"
                              className="history-action-btn danger"
                              onClick={() => setDeleteTarget(inv)}
                              title="Delete draft invoice"
                              aria-label={`Delete ${inv.invoiceNumber}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedInvoice && (
        <div
          className="history-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Invoice details"
        >
          <div className="history-modal">
            <div className="history-modal-head">
              <div>
                <span className="inv-preview-badge">
                  {(selectedInvoice.status || "draft").replace("_", " ")}
                </span>
                <h3>Invoice {selectedInvoice.invoiceNumber}</h3>
              </div>
              <button
                type="button"
                className="inv-icon-btn"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="history-modal-meta">
              <div>
                <span>Billed By</span>
                <strong>
                  {selectedInvoice.businessProfile?.businessName || "Your Business"}
                </strong>
              </div>
              <div>
                <span>Billed To</span>
                <strong>
                  {selectedInvoice.clientDetails?.companyName ||
                    selectedInvoice.clientDetails?.clientName ||
                    "Client"}
                </strong>
              </div>
              <div>
                <span>Invoice Date</span>
                <strong>{formatDateShort(selectedInvoice.invoiceDate)}</strong>
              </div>
              <div>
                <span>Due Date</span>
                <strong>{formatDateShort(selectedInvoice.dueDate)}</strong>
              </div>
              <div>
                <span>Amount Paid</span>
                <strong>{formatMoney(selectedInvoice.amountPaid)}</strong>
              </div>
              <div>
                <span>Balance Due</span>
                <strong>{formatMoney(selectedInvoice.balanceDue)}</strong>
              </div>
            </div>

            <div className="table-scroll">
              <table className="inv-preview-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Tax</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedInvoice.items || []).map((item, idx) => (
                    <tr key={`${item.productName}-${idx}`}>
                      <td>{item.productName}</td>
                      <td>{item.quantity}</td>
                      <td>{formatMoney(item.unitPrice)}</td>
                      <td>{formatMoney(item.taxAmount)}</td>
                      <td>
                        <strong>{formatMoney(item.lineTotal)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="history-modal-footer">
              <div className="history-modal-total">
                <span>Grand Total:</span>
                <strong>{formatMoney(selectedInvoice.grandTotal)}</strong>
              </div>

              <div className="history-modal-buttons">
                {selectedInvoice.status === "draft" && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      navigate("/create-invoice", {
                        state: { editInvoice: selectedInvoice },
                      })
                    }
                  >
                    <Pencil size={15} />
                    <span>Edit Draft</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => generateInvoicePdf(selectedInvoice)}
                >
                  <Download size={15} />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Draft Invoice"
        message={`Are you sure you want to delete draft invoice "${deleteTarget?.invoiceNumber}"? This cannot be undone.`}
        confirmLabel="Delete Invoice"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default InvoiceHistory;
