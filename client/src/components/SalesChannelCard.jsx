import {
  MoreHorizontal,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { formatMoney } from "../utils/invoiceHelpers";

function SalesChannelCard({ invoices = [] }) {
  const activeInvoices = invoices.filter((inv) => inv.status !== "cancelled");
  const totalBilled = activeInvoices.reduce(
    (sum, inv) => sum + (Number(inv.grandTotal) || 0),
    0
  );

  const buckets = {
    paid: { count: 0, amount: 0 },
    unpaid: { count: 0, amount: 0 },
    partial: { count: 0, amount: 0 },
    overdue: { count: 0, amount: 0 },
  };

  for (const inv of activeInvoices) {
    const grand = Number(inv.grandTotal) || 0;
    const balance = Number(inv.balanceDue) || 0;
    if (inv.status === "paid") {
      buckets.paid.count += 1;
      buckets.paid.amount += grand;
    } else if (inv.status === "partially_paid") {
      buckets.partial.count += 1;
      buckets.partial.amount += balance;
    } else if (inv.status === "overdue") {
      buckets.overdue.count += 1;
      buckets.overdue.amount += balance;
    } else {
      buckets.unpaid.count += 1;
      buckets.unpaid.amount += balance;
    }
  }

  const totalCount = Math.max(1, activeInvoices.length);
  const collectionPct =
    totalBilled > 0
      ? Math.round(
          (activeInvoices.reduce(
            (sum, inv) => sum + (Number(inv.amountPaid) || 0),
            0
          ) /
            totalBilled) *
            100
        )
      : 0;

  const cards = [
    {
      name: "Paid",
      amount: formatMoney(buckets.paid.amount),
      deals: `${buckets.paid.count} invoices`,
      icon: CheckCircle2,
      tone: "emerald",
      sharePct: (buckets.paid.count / totalCount) * 100,
    },
    {
      name: "Unpaid (Draft/Sent)",
      amount: formatMoney(buckets.unpaid.amount),
      deals: `${buckets.unpaid.count} invoices`,
      icon: FileText,
      tone: "teal",
      sharePct: (buckets.unpaid.count / totalCount) * 100,
    },
    {
      name: "Partially Paid",
      amount: formatMoney(buckets.partial.amount),
      deals: `${buckets.partial.count} invoices`,
      icon: Clock,
      tone: "indigo",
      sharePct: (buckets.partial.count / totalCount) * 100,
    },
    {
      name: "Overdue",
      amount: formatMoney(buckets.overdue.amount),
      deals: `${buckets.overdue.count} invoices`,
      icon: AlertTriangle,
      tone: "sky",
      sharePct: (buckets.overdue.count / totalCount) * 100,
    },
  ];

  return (
    <div className="dash-card channel-card">
      <div className="dash-card-header">
        <h3>Invoice Status Distribution</h3>
        <button
          type="button"
          className="card-dots-btn"
          aria-label="Status distribution options"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="channel-total-row">
        <strong>{formatMoney(totalBilled)}</strong>
        <span className="trend-badge positive">
          <TrendingUp size={12} />
          {collectionPct}% collected
        </span>
      </div>

      <div className="channel-progress-bar" aria-label="Invoice status distribution">
        {cards.map((ch) => (
          <span
            key={ch.name}
            className={`channel-segment tone-${ch.tone}`}
            style={{ width: `${Math.max(ch.sharePct, activeInvoices.length ? 0 : 25)}%` }}
            title={`${ch.name}: ${ch.deals}`}
          />
        ))}
      </div>

      <div className="channel-grid">
        {cards.map((ch) => {
          const Icon = ch.icon;
          return (
            <div className="channel-mini-card" key={ch.name}>
              <div className="channel-mini-label">
                <span className={`channel-badge tone-${ch.tone}`}>
                  <Icon size={12} />
                </span>
                <span>{ch.name}</span>
              </div>
              <strong className="channel-mini-amount">{ch.amount}</strong>
              <span className="channel-mini-deals">{ch.deals}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default SalesChannelCard;
