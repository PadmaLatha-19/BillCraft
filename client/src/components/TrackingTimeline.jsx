import {
  FilePlus2,
  Send,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  DollarSign,
  User,
  Mail,
  XCircle,
} from "lucide-react";
import TrackingStatusBadge from "./TrackingStatusBadge";
import {
  calculateOverdueDays,
  formatDateShort,
  formatDateTimeLabel,
  formatMoney,
} from "../utils/invoiceHelpers";

function buildInvoiceStages(invoice) {
  const status = invoice.status || "draft";
  const createdTime = formatDateTimeLabel(invoice.createdAt || invoice.invoiceDate);
  const updatedTime = formatDateTimeLabel(invoice.updatedAt);

  if (status === "cancelled") {
    return [
      {
        stage: "Invoice Created",
        icon: FilePlus2,
        state: "completed",
        time: createdTime,
        note: "Invoice created in BillCraft.",
      },
      {
        stage: "Invoice Cancelled",
        icon: XCircle,
        state: "overdue",
        time: updatedTime,
        note: "This invoice was cancelled and is no longer active.",
      },
    ];
  }

  const isSentOrBeyond = ["sent", "partially_paid", "paid", "overdue"].includes(
    status
  );
  const isPaid = status === "paid";
  const isOverdue = status === "overdue";

  return [
    {
      stage: "Invoice Created",
      icon: FilePlus2,
      state: "completed",
      time: createdTime,
      note: `Invoice ${invoice.invoiceNumber} generated.`,
    },
    {
      stage: "Invoice Sent",
      icon: Send,
      state: isSentOrBeyond ? "completed" : "active",
      time: isSentOrBeyond ? updatedTime : "Draft — not sent yet",
      note: isSentOrBeyond
        ? "Marked as sent to customer."
        : "Mark invoice as sent when ready.",
    },
    {
      stage: "Payment Pending",
      icon: Clock,
      state: isPaid
        ? "completed"
        : isOverdue
        ? "overdue"
        : isSentOrBeyond
        ? "active"
        : "upcoming",
      time: isPaid
        ? "Settled"
        : status === "partially_paid"
        ? `Partial: ${formatMoney(invoice.amountPaid)} paid`
        : isOverdue
        ? `Due ${formatDateShort(invoice.dueDate)}`
        : "Awaiting payment",
      note:
        status === "partially_paid"
          ? `Remaining balance: ${formatMoney(invoice.balanceDue)}`
          : isOverdue
          ? "Invoice has passed its due date."
          : "Payment tracking against due date.",
    },
    {
      stage: "Payment Received",
      icon: CheckCircle2,
      state: isPaid ? "completed" : "upcoming",
      time: isPaid ? updatedTime : "Pending",
      note: isPaid
        ? `Full amount (${formatMoney(invoice.amountPaid || invoice.grandTotal)}) settled.`
        : "Will complete once full balance is received.",
    },
  ];
}

function TrackingTimeline({ invoice, updatingStatus, onUpdateStatus }) {
  if (!invoice) {
    return (
      <div className="tracking-detail-empty">
        <Clock size={34} />
        <h3>Select an invoice</h3>
        <p>Choose any invoice from the list to inspect its tracking status.</p>
      </div>
    );
  }

  const overdueDays =
    invoice.status === "overdue" ? calculateOverdueDays(invoice.dueDate) : 0;
  const stages = buildInvoiceStages(invoice);
  const clientName =
    invoice.clientDetails?.companyName ||
    invoice.clientDetails?.clientName ||
    "Client";
  const clientEmail = invoice.clientDetails?.email || "";

  const canMarkSent = invoice.status === "draft";
  const canCancel = invoice.status === "draft" || invoice.status === "sent";

  return (
    <div className="tracking-detail-card">
      <div className="tracking-detail-header">
        <div>
          <span className="tracking-detail-kicker">Tracking Details</span>
          <h3>{invoice.invoiceNumber}</h3>
        </div>
        <TrackingStatusBadge status={invoice.status} />
      </div>

      <div className="tracking-customer-box">
        <div className="tracking-customer-row">
          <User size={16} />
          <strong>{clientName}</strong>
        </div>
        {clientEmail && (
          <div className="tracking-customer-row muted">
            <Mail size={15} />
            <span>{clientEmail}</span>
          </div>
        )}
      </div>

      <div className="tracking-meta-grid">
        <div className="tracking-meta-tile">
          <span>Invoice Amount</span>
          <strong>{formatMoney(invoice.grandTotal)}</strong>
        </div>
        <div className="tracking-meta-tile">
          <span>Balance Due</span>
          <strong>{formatMoney(invoice.balanceDue)}</strong>
        </div>
        <div className="tracking-meta-tile">
          <span>Invoice Date</span>
          <strong>{formatDateShort(invoice.invoiceDate)}</strong>
        </div>
        <div className="tracking-meta-tile">
          <span>Due Date</span>
          <strong>{formatDateShort(invoice.dueDate)}</strong>
        </div>
      </div>

      {invoice.status === "overdue" && (
        <div className="tracking-alert-overdue" role="status">
          <div className="tracking-alert-icon">
            <AlertTriangle size={20} />
          </div>
          <div className="tracking-alert-body">
            <div className="tracking-alert-title">
              <strong>Overdue Payment Alert</strong>
              <span className="tracking-overdue-days-pill">
                {overdueDays} {overdueDays === 1 ? "day" : "days"} overdue
              </span>
            </div>
            <p>
              Outstanding balance:{" "}
              <strong>{formatMoney(invoice.balanceDue)}</strong>
            </p>
          </div>
        </div>
      )}

      {invoice.status === "paid" && (
        <div className="tracking-alert-paid" role="status">
          <div className="tracking-alert-icon">
            <CheckCircle2 size={20} />
          </div>
          <div className="tracking-alert-body">
            <strong>Payment Completed</strong>
            <div className="tracking-paid-facts">
              <span>
                <Calendar size={14} />
                Last Updated:{" "}
                <strong>{formatDateTimeLabel(invoice.updatedAt)}</strong>
              </span>
              <span>
                <DollarSign size={14} />
                Amount Paid:{" "}
                <strong>
                  {formatMoney(invoice.amountPaid ?? invoice.grandTotal)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {(canMarkSent || canCancel) && onUpdateStatus && (
        <div className="tracking-status-actions">
          {canMarkSent && (
            <button
              type="button"
              className="btn-primary"
              disabled={updatingStatus}
              onClick={() => onUpdateStatus(invoice._id, "sent")}
            >
              <Send size={15} />
              <span>{updatingStatus ? "Updating..." : "Mark as Sent"}</span>
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              className="btn-danger-outline"
              disabled={updatingStatus}
              onClick={() => onUpdateStatus(invoice._id, "cancelled")}
            >
              <XCircle size={15} />
              <span>Cancel Invoice</span>
            </button>
          )}
        </div>
      )}

      <div className="tracking-timeline-section">
        <h4>Payment Progress Timeline</h4>
        <ol className="tracking-timeline">
          {stages.map((step, idx) => {
            const Icon = step.icon;
            const isLast = idx === stages.length - 1;

            return (
              <li
                key={step.stage}
                className={`tracking-step state-${step.state} ${
                  isLast ? "is-last" : ""
                }`}
              >
                <div className="tracking-step-rail">
                  <span className="tracking-step-dot">
                    <Icon size={16} />
                  </span>
                  {!isLast && <span className="tracking-step-line" />}
                </div>

                <div className="tracking-step-content">
                  <div className="tracking-step-top">
                    <strong>{step.stage}</strong>
                    <span className="tracking-step-time">{step.time}</span>
                  </div>
                  {step.note && (
                    <p className="tracking-step-note">{step.note}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export default TrackingTimeline;
