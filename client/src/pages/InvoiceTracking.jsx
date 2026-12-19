import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Calendar,
  RotateCcw,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  X,
} from "lucide-react";
import * as invoiceService from "../services/invoiceService";
import {
  formatDateShort,
  formatMoney,
  toInputDate,
} from "../utils/invoiceHelpers";
import TrackingStatusBadge from "../components/TrackingStatusBadge";
import TrackingTimeline from "../components/TrackingTimeline";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";

const STATUS_FILTERS = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Paid", value: "paid" },
  { label: "Partial", value: "partially_paid" },
  { label: "Overdue", value: "overdue" },
  { label: "Cancelled", value: "cancelled" },
];

function InvoiceTracking() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true;
    invoiceService
      .getInvoices()
      .then((res) => {
        if (!active) return;
        const list = res.invoices || [];
        setInvoices(list);
        if (list.length > 0) {
          setSelectedId(list[0]._id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || "Unable to load invoice tracking data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const statusCounts = useMemo(() => {
    const counts = {
      all: invoices.length,
      draft: 0,
      sent: 0,
      paid: 0,
      partially_paid: 0,
      overdue: 0,
      cancelled: 0,
    };
    let outstandingTotal = 0;

    for (const inv of invoices) {
      if (counts[inv.status] !== undefined) {
        counts[inv.status] += 1;
      }
      if (!["paid", "cancelled"].includes(inv.status)) {
        outstandingTotal += Number(inv.balanceDue) || 0;
      }
    }

    return { ...counts, outstandingTotal };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return invoices.filter((inv) => {
      if (statusFilter !== "all" && inv.status !== statusFilter) {
        return false;
      }

      if (q) {
        const matchesNo = (inv.invoiceNumber || "").toLowerCase().includes(q);
        const matchesClient = (inv.clientDetails?.clientName || "")
          .toLowerCase()
          .includes(q);
        const matchesCompany = (inv.clientDetails?.companyName || "")
          .toLowerCase()
          .includes(q);
        if (!matchesNo && !matchesClient && !matchesCompany) {
          return false;
        }
      }

      const invDate = toInputDate(inv.invoiceDate);
      if (dateFrom && invDate < dateFrom) return false;
      if (dateTo && invDate > dateTo) return false;

      return true;
    });
  }, [invoices, searchQuery, statusFilter, dateFrom, dateTo]);

  const selectedInvoice = useMemo(() => {
    if (filteredInvoices.length === 0) return null;
    return (
      filteredInvoices.find((inv) => inv._id === selectedId) ||
      filteredInvoices[0]
    );
  }, [filteredInvoices, selectedId]);

  const handleUpdateStatus = async (invoiceId, nextStatus) => {
    setUpdatingStatus(true);
    setLoadError("");
    setNotice("");
    try {
      const res = await invoiceService.updateInvoiceStatus(
        invoiceId,
        nextStatus
      );
      const updated = res.invoice;
      setInvoices((prev) =>
        prev.map((inv) => (inv._id === invoiceId ? updated : inv))
      );
      setNotice(
        `Invoice ${updated.invoiceNumber} status updated to ${updated.status}.`
      );
    } catch (err) {
      setLoadError(err.message || "Unable to update invoice status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== "all" ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="tracking-page">
      {/* Summary Metrics Strip */}
      <section className="tracking-summary-grid" aria-label="Tracking overview">
        <div className="tracking-summary-card">
          <div className="tracking-summary-icon purple">
            <FileText size={18} />
          </div>
          <div>
            <span>Total Tracked</span>
            <strong>{statusCounts.all}</strong>
          </div>
        </div>

        <div className="tracking-summary-card">
          <div className="tracking-summary-icon green">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <span>Paid Invoices</span>
            <strong>{statusCounts.paid}</strong>
          </div>
        </div>

        <div className="tracking-summary-card">
          <div className="tracking-summary-icon amber">
            <Clock size={18} />
          </div>
          <div>
            <span>Sent / Partial</span>
            <strong>{statusCounts.sent + statusCounts.partially_paid}</strong>
          </div>
        </div>

        <div className="tracking-summary-card">
          <div className="tracking-summary-icon red">
            <AlertTriangle size={18} />
          </div>
          <div>
            <span>Overdue ({statusCounts.overdue})</span>
            <strong>{formatMoney(statusCounts.outstandingTotal)}</strong>
          </div>
        </div>
      </section>

      {/* Search & Filters Bar */}
      <section className="tracking-filters-card" aria-label="Search and filters">
        <div className="tracking-filters-top">
          <div className="tracking-search-input">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by invoice number or customer name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search by invoice number or customer name"
            />
            {searchQuery && (
              <button
                type="button"
                className="tracking-clear-btn"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="tracking-date-filters">
            <label className="tracking-date-field">
              <Calendar size={15} />
              <span>From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Filter from invoice date"
              />
            </label>

            <label className="tracking-date-field">
              <Calendar size={15} />
              <span>To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Filter to invoice date"
              />
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                className="tracking-reset-btn"
                onClick={handleResetFilters}
              >
                <RotateCcw size={14} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="tracking-status-tabs" role="tablist" aria-label="Status filter">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st.value}
              type="button"
              role="tab"
              aria-selected={statusFilter === st.value}
              className={`tracking-status-tab ${
                statusFilter === st.value ? "active" : ""
              }`}
              onClick={() => setStatusFilter(st.value)}
            >
              <span>{st.label}</span>
              <span className="tracking-tab-count">
                {statusCounts[st.value] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </section>

      <FeedbackBanner
        type="success"
        message={notice}
        onDismiss={() => setNotice("")}
      />
      <FeedbackBanner
        type="error"
        message={loadError}
        onDismiss={() => setLoadError("")}
      />

      {/* Main Master-Detail Content */}
      <section className="tracking-workspace">
        <div className="tracking-list-card">
          <div className="tracking-list-header">
            <h3>Tracked Invoices</h3>
            <span>
              {filteredInvoices.length}{" "}
              {filteredInvoices.length === 1 ? "invoice" : "invoices"}
            </span>
          </div>

          {loading ? (
            <LoadingState message="Loading tracked invoices..." />
          ) : filteredInvoices.length === 0 ? (
            <div className="tracking-empty-state">
              <FileText size={28} />
              <p>No invoices match your search or filter criteria.</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="tracking-reset-btn"
                  onClick={handleResetFilters}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="tracking-table-scroll">
              <table className="tracking-table">
                <thead>
                  <tr>
                    <th>Invoice No</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Invoice Date</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv) => {
                    const isSelected = selectedInvoice?._id === inv._id;
                    const customerName =
                      inv.clientDetails?.companyName ||
                      inv.clientDetails?.clientName ||
                      "Client";

                    return (
                      <tr
                        key={inv._id}
                        className={isSelected ? "selected" : ""}
                        onClick={() => setSelectedId(inv._id)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(inv._id);
                          }
                        }}
                      >
                        <td className="tracking-inv-no-cell">
                          {inv.invoiceNumber}
                        </td>
                        <td>
                          <div className="tracking-cust-cell">
                            <strong>{customerName}</strong>
                            <span>{inv.clientDetails?.email || ""}</span>
                          </div>
                        </td>
                        <td className="tracking-amount-cell">
                          {formatMoney(inv.grandTotal)}
                        </td>
                        <td>{formatDateShort(inv.invoiceDate)}</td>
                        <td>{formatDateShort(inv.dueDate)}</td>
                        <td>
                          <TrackingStatusBadge status={inv.status} />
                        </td>
                        <td className="tracking-updated-cell">
                          {formatDateShort(inv.updatedAt || inv.invoiceDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside
          className="tracking-detail-column"
          aria-label="Selected invoice timeline"
        >
          <TrackingTimeline
            invoice={selectedInvoice}
            updatingStatus={updatingStatus}
            onUpdateStatus={handleUpdateStatus}
          />
        </aside>
      </section>
    </div>
  );
}

export default InvoiceTracking;
