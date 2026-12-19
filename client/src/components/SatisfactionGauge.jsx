import { Maximize2 } from "lucide-react";

const TOTAL_TICKS = 48;

function SatisfactionGauge({ invoices = [] }) {
  const activeInvoices = invoices.filter((inv) => inv.status !== "cancelled");
  const totalCount = activeInvoices.length;

  const paidCount = activeInvoices.filter((inv) => inv.status === "paid").length;
  const partialCount = activeInvoices.filter(
    (inv) => inv.status === "partially_paid"
  ).length;

  const paidPct = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;
  const partialPct =
    totalCount > 0 ? Math.round((partialCount / totalCount) * 100) : 0;
  const unpaidPct = totalCount > 0 ? Math.max(0, 100 - paidPct - partialPct) : 0;

  const getTickColor = (index) => {
    if (totalCount === 0) return "#e2e8f0";
    const ratio = ((index + 1) / TOTAL_TICKS) * 100;
    if (ratio <= paidPct) return "#2ab589";
    if (ratio <= paidPct + partialPct) return "#ea7f53";
    return "#7c6ce7";
  };

  const ticks = Array.from({ length: TOTAL_TICKS }, (_, idx) => {
    const angle = (idx / TOTAL_TICKS) * 360 - 90;
    const rad = (angle * Math.PI) / 180;
    const r1 = 62;
    const r2 = 80;
    const cx = 95;
    const cy = 95;

    return {
      x1: cx + r1 * Math.cos(rad),
      y1: cy + r1 * Math.sin(rad),
      x2: cx + r2 * Math.cos(rad),
      y2: cy + r2 * Math.sin(rad),
      color: getTickColor(idx),
    };
  });

  const segments = [
    { label: "Paid", pct: paidPct, color: "#2ab589" },
    { label: "Partial", pct: partialPct, color: "#ea7f53" },
    { label: "Pending/Overdue", pct: unpaidPct, color: "#7c6ce7" },
  ];

  return (
    <div className="dash-card satisfaction-card">
      <div className="dash-card-header">
        <h3>Payment Completion</h3>
        <button
          type="button"
          className="card-icon-btn"
          aria-label="Payment completion overview"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      <div className="gauge-wrapper">
        <svg viewBox="0 0 190 190" className="gauge-svg" aria-hidden="true">
          {ticks.map((tick, idx) => (
            <line
              key={idx}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={tick.color}
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}
        </svg>
        <div className="gauge-center">
          <strong>{paidPct}%</strong>
          <span>
            {totalCount} {totalCount === 1 ? "Invoice" : "Invoices"}
          </span>
        </div>
      </div>

      <div className="satisfaction-legend">
        {segments.map((seg) => (
          <div className="legend-item" key={seg.label}>
            <span
              className="legend-bar"
              style={{ backgroundColor: seg.color }}
            />
            <span className="legend-label">{seg.label}</span>
            <strong>{seg.pct}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default SatisfactionGauge;
