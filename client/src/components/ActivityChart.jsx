import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatMoney } from "../utils/invoiceHelpers";

const TIMEFRAMES = ["1D", "1W", "1M", "6M", "1Y", "ALL"];

function buildBuckets(invoices, timeframe) {
  const now = new Date();
  const activeInvoices = invoices.filter((inv) => inv.status !== "cancelled");

  if (timeframe === "1D") {
    const slots = Array.from({ length: 12 }, (_, idx) => {
      const hour = idx * 2;
      return {
        label: `${String(hour).padStart(2, "0")}:00`,
        startHour: hour,
        endHour: hour + 2,
        value: 0,
      };
    });

    const todayKey = now.toISOString().slice(0, 10);
    for (const inv of activeInvoices) {
      const d = new Date(inv.invoiceDate || inv.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      if (d.toISOString().slice(0, 10) !== todayKey) continue;
      const bucketIdx = Math.min(11, Math.floor(d.getHours() / 2));
      slots[bucketIdx].value += Number(inv.grandTotal) || 0;
    }
    return slots;
  }

  if (timeframe === "1W") {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        key,
        label: d.toLocaleDateString("en-US", { day: "2-digit", weekday: "short" }),
        value: 0,
      };
    });

    const map = new Map(days.map((d) => [d.key, d]));
    for (const inv of activeInvoices) {
      const d = new Date(inv.invoiceDate || inv.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const bucket = map.get(d.toISOString().slice(0, 10));
      if (bucket) bucket.value += Number(inv.grandTotal) || 0;
    }
    return days;
  }

  if (timeframe === "1M") {
    const weeks = Array.from({ length: 4 }, (_, i) => ({
      label: `Week ${i + 1}`,
      value: 0,
    }));
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - 28);

    for (const inv of activeInvoices) {
      const d = new Date(inv.invoiceDate || inv.createdAt);
      if (Number.isNaN(d.getTime()) || d < cutoff) continue;
      const diffDays = Math.floor((d - cutoff) / (1000 * 60 * 60 * 24));
      const idx = Math.min(3, Math.max(0, Math.floor(diffDays / 7)));
      weeks[idx].value += Number(inv.grandTotal) || 0;
    }
    return weeks;
  }

  const monthCount = timeframe === "6M" ? 6 : 12;
  const months = Array.from({ length: monthCount }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (monthCount - 1 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: d.toLocaleDateString("en-US", { month: "short" }),
      value: 0,
    };
  });

  const map = new Map(months.map((m) => [m.key, m]));
  for (const inv of activeInvoices) {
    const d = new Date(inv.invoiceDate || inv.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = map.get(key);
    if (bucket) bucket.value += Number(inv.grandTotal) || 0;
  }
  return months;
}

function ActivityChart({ invoices = [] }) {
  const [timeframe, setTimeframe] = useState("6M");
  const [hoverIndex, setHoverIndex] = useState(null);

  const points = useMemo(
    () => buildBuckets(invoices, timeframe),
    [invoices, timeframe]
  );

  const totalPeriodRevenue = points.reduce((sum, pt) => sum + pt.value, 0);
  const maxRaw = Math.max(...points.map((p) => p.value), 0);
  const maxVal = maxRaw > 0 ? maxRaw * 1.18 : 100;

  const peakIndex = points.reduce(
    (bestIdx, pt, idx) => (pt.value > points[bestIdx].value ? idx : bestIdx),
    0
  );
  const activeIndex = hoverIndex !== null && hoverIndex < points.length ? hoverIndex : peakIndex;

  const svgWidth = 1200;
  const svgHeight = 220;
  const stepX = svgWidth / Math.max(1, points.length);

  const linePoints = points
    .map((pt, idx) => {
      const x = idx * stepX + stepX / 2;
      const y = svgHeight - (pt.value / maxVal) * svgHeight;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="dash-card activity-card">
      <div className="activity-header">
        <div>
          <div className="activity-title-row">
            <span>Invoice Revenue Activity</span>
            <ChevronDown size={15} />
          </div>
          <div className="activity-metric-row">
            <strong>{formatMoney(totalPeriodRevenue)}</strong>
            <span className="activity-trend">
              <span className="activity-trend-pct">
                {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"}
              </span>{" "}
              in selected range
            </span>
          </div>
        </div>

        <div className="timeframe-pills" role="tablist" aria-label="Chart timeframe">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              role="tab"
              aria-selected={timeframe === tf}
              className={`timeframe-pill ${timeframe === tf ? "active" : ""}`}
              onClick={() => {
                setTimeframe(tf);
                setHoverIndex(null);
              }}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="activity-chart-area">
        <div className="chart-grid-lines" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>

        <svg
          className="chart-trend-line"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            fill="none"
            stroke="#59b595"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePoints}
          />
          {points.map((pt, idx) => {
            const cx = idx * stepX + stepX / 2;
            const cy = svgHeight - (pt.value / maxVal) * svgHeight;
            const isSelected = idx === activeIndex && pt.value > 0;
            return (
              <circle
                key={pt.label}
                cx={cx}
                cy={cy}
                r={isSelected ? 6 : 0}
                fill="#ffffff"
                stroke="#146c53"
                strokeWidth="3"
              />
            );
          })}
        </svg>

        <div
          className="chart-bars"
          style={{
            gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
          }}
        >
          {points.map((pt, idx) => {
            const heightPct =
              pt.value > 0 ? Math.max(12, (pt.value / maxVal) * 100) : 6;
            const isSelected = idx === activeIndex;

            return (
              <button
                key={pt.label}
                type="button"
                className={`chart-bar-col ${isSelected ? "active" : ""}`}
                onClick={() => setHoverIndex(idx)}
                onMouseEnter={() => setHoverIndex(idx)}
              >
                <div className="chart-bar-track">
                  {isSelected && (
                    <span
                      className="chart-tooltip"
                      style={{ bottom: `calc(${heightPct}% + 10px)` }}
                    >
                      {formatMoney(pt.value)}
                    </span>
                  )}
                  <div
                    className="chart-bar-fill"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="chart-bar-label">{pt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default ActivityChart;
