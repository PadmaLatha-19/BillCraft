import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Bell,
  ArrowRight,
} from "lucide-react";
import * as invoiceService from "../services/invoiceService";
import * as recurringInvoiceService from "../services/recurringInvoiceService";
import { formatDateShort, formatMoney } from "../utils/invoiceHelpers";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";

function Notifications() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    let active = true;
    Promise.all([
      invoiceService.getInvoices(),
      recurringInvoiceService
        .getUpcomingRecurringInvoices({ days: 7 })
        .catch(() => ({ upcoming: [] })),
    ])
      .then(([invRes, recRes]) => {
        if (!active) return;
        const derived = [];

        for (const inv of invRes.invoices || []) {
          const clientName =
            inv.clientDetails?.companyName ||
            inv.clientDetails?.clientName ||
            "Client";
          if (inv.status === "overdue") {
            derived.push({
              id: `ov-${inv._id}`,
              type: "overdue",
              title: `Overdue Invoice: ${inv.invoiceNumber}`,
              message: `${clientName} has an outstanding balance of ${formatMoney(
                inv.balanceDue
              )} (due ${formatDateShort(inv.dueDate)}).`,
              time: formatDateShort(inv.dueDate),
              link: "/tracking",
            });
          } else if (inv.status === "paid") {
            derived.push({
              id: `pd-${inv._id}`,
              type: "payment",
              title: `Paid Invoice: ${inv.invoiceNumber}`,
              message: `${clientName} settled ${formatMoney(inv.grandTotal)}.`,
              time: formatDateShort(inv.updatedAt),
              link: "/invoices",
            });
          }
        }

        for (const rec of recRes.upcoming || []) {
          if (rec.isDue) {
            derived.push({
              id: `rec-${rec._id}`,
              type: "recurring",
              title: `Recurring Schedule Due: ${rec.recurringInvoiceNumber}`,
              message: `${
                rec.clientDetails?.companyName ||
                rec.clientDetails?.clientName ||
                "Client"
              } schedule (${formatMoney(rec.grandTotal)}) is ready to generate.`,
              time: formatDateShort(rec.nextInvoiceDate),
              link: "/recurring-invoices",
            });
          }
        }

        setAlerts(derived);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load live notifications.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleItems =
    filter === "Action Required"
      ? alerts.filter((a) => a.type === "overdue" || a.type === "recurring")
      : alerts;

  const iconMap = {
    payment: CheckCircle2,
    overdue: AlertTriangle,
    recurring: RefreshCw,
  };

  return (
    <div className="module-page">
      <div className="module-toolbar">
        <div className="module-filter-tabs">
          <button
            type="button"
            className={`module-tab-btn ${filter === "All" ? "active" : ""}`}
            onClick={() => setFilter("All")}
          >
            All ({alerts.length})
          </button>
          <button
            type="button"
            className={`module-tab-btn ${
              filter === "Action Required" ? "active" : ""
            }`}
            onClick={() => setFilter("Action Required")}
          >
            Action Required (
            {
              alerts.filter(
                (a) => a.type === "overdue" || a.type === "recurring"
              ).length
            }
            )
          </button>
        </div>
      </div>

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError("")}
      />

      {loading ? (
        <LoadingState message="Checking invoices and recurring schedules..." />
      ) : (
        <div className="notifications-list">
          {visibleItems.map((n) => {
            const Icon = iconMap[n.type] || Bell;
            return (
              <div key={n.id} className="notification-card unread">
                <div
                  className={`notification-type-icon type-${
                    n.type === "recurring" ? "quote" : n.type
                  }`}
                >
                  <Icon size={20} />
                </div>

                <div className="notification-body">
                  <div className="notification-top">
                    <strong>{n.title}</strong>
                    <span>{n.time}</span>
                  </div>
                  <p>{n.message}</p>
                </div>

                <button
                  type="button"
                  className="module-icon-btn"
                  onClick={() => navigate(n.link)}
                >
                  <span>Open</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            );
          })}

          {visibleItems.length === 0 && (
            <div className="module-card module-empty-cell">
              You&apos;re all caught up! No overdue invoices or due recurring
              schedules found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Notifications;
