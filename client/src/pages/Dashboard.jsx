import { useEffect, useState } from "react";
import {
  Download,
  ChevronDown,
  CheckCircle2,
  FileText,
  DollarSign,
  Clock,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import * as invoiceService from "../services/invoiceService";
import { formatMoney, formatDateShort } from "../utils/invoiceHelpers";
import ActivityChart from "../components/ActivityChart";
import SalesChannelCard from "../components/SalesChannelCard";
import StatCard from "../components/StatCard";
import SatisfactionGauge from "../components/SatisfactionGauge";
import BestSellingTable from "../components/BestSellingTable";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";

function Dashboard() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchDashboardData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await invoiceService.getInvoices();
      setInvoices(res.invoices || []);
    } catch (err) {
      setError(err.message || "Unable to load dashboard analytics.");
    } finally {
      setLoading(false);
    }
  };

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
        setError(err.message || "Unable to load dashboard analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeInvoices = invoices.filter((inv) => inv.status !== "cancelled");
  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter((inv) => inv.status === "paid").length;
  const overdueInvoices = invoices.filter(
    (inv) => inv.status === "overdue"
  ).length;
  const unpaidInvoices = invoices.filter((inv) =>
    ["draft", "sent"].includes(inv.status)
  ).length;
  const partialInvoices = invoices.filter(
    (inv) => inv.status === "partially_paid"
  ).length;

  const totalRevenue = activeInvoices.reduce(
    (sum, inv) => sum + (Number(inv.grandTotal) || 0),
    0
  );
  const outstandingAmount = activeInvoices.reduce(
    (sum, inv) => sum + (Number(inv.balanceDue) || 0),
    0
  );

  const kpiCards = [
    {
      title: "Total Invoices",
      value: String(totalInvoices),
      trend: `${paidInvoices} paid`,
      isPositive: true,
      icon: FileText,
    },
    {
      title: "Total Revenue",
      value: formatMoney(totalRevenue),
      trend: `${partialInvoices} partial`,
      isPositive: true,
      icon: DollarSign,
    },
    {
      title: "Outstanding Amount",
      value: formatMoney(outstandingAmount),
      trend: `${unpaidInvoices} unpaid`,
      isPositive: outstandingAmount === 0,
      icon: Clock,
    },
    {
      title: "Overdue Invoices",
      value: String(overdueInvoices),
      trend: overdueInvoices > 0 ? "Needs follow-up" : "All on track",
      isPositive: overdueInvoices === 0,
      icon: AlertTriangle,
    },
  ];

  const handleExportCsv = () => {
    if (invoices.length === 0) {
      setNotice("No invoices available to export.");
      return;
    }

    const headers = [
      "Invoice Number",
      "Client",
      "Invoice Date",
      "Due Date",
      "Grand Total",
      "Amount Paid",
      "Balance Due",
      "Status",
    ];
    const rows = invoices.map((inv) => [
      inv.invoiceNumber,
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
    link.download = "billcraft-dashboard-invoices.csv";
    link.click();
    URL.revokeObjectURL(url);

    setNotice("Exported invoice analytics report as CSV.");
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <div className="dashboard-status-pill">
          <CheckCircle2 size={15} />
          <span>Synced with MongoDB</span>
        </div>

        <div className="dashboard-toolbar-actions">
          <button
            type="button"
            className="dash-outline-btn"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "ui-spin" : ""} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="dash-emerald-btn"
            onClick={handleExportCsv}
          >
            <Download size={15} />
            <span>Exports</span>
            <ChevronDown size={14} />
          </button>
        </div>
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
        <LoadingState message="Loading real-time dashboard analytics..." />
      ) : (
        <>
          <section className="dashboard-top-row">
            <ActivityChart invoices={invoices} />
            <SalesChannelCard invoices={invoices} />
          </section>

          <section className="dashboard-kpi-row">
            {kpiCards.map((card) => (
              <StatCard
                key={card.title}
                title={card.title}
                value={card.value}
                trend={card.trend}
                isPositive={card.isPositive}
                icon={card.icon}
              />
            ))}
          </section>

          <section className="dashboard-bottom-row">
            <SatisfactionGauge invoices={invoices} />
            <BestSellingTable invoices={invoices} />
          </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
