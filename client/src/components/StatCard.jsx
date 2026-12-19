import { MoreHorizontal, TrendingUp, TrendingDown } from "lucide-react";

function StatCard({ title, value, trend, isPositive = true, icon: Icon }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card-top">
        <div className="kpi-title-group">
          {Icon && (
            <span className="kpi-icon">
              <Icon size={16} />
            </span>
          )}
          <span className="kpi-title">{title}</span>
        </div>
        <button
          type="button"
          className="card-dots-btn"
          aria-label={`${title} options`}
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      <div className="kpi-value">{value}</div>

      <div className="kpi-footer">
        <span className={`trend-badge ${isPositive ? "positive" : "negative"}`}>
          {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {trend}
        </span>
        <span className="kpi-period">vs last period</span>
      </div>
    </div>
  );
}

export default StatCard;
