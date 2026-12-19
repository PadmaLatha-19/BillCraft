import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Maximize2, ArrowUpDown, FileText } from "lucide-react";
import { formatDateShort, formatMoney } from "../utils/invoiceHelpers";

function BestSellingTable({ invoices = [] }) {
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: null, dir: "asc" });

  const handleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );
  };

  const recentRows = invoices.slice(0, 6);

  const sortedRows = [...recentRows].sort((a, b) => {
    if (!sortConfig.key) return 0;
    const factor = sortConfig.dir === "asc" ? 1 : -1;

    if (sortConfig.key === "grandTotal") {
      return ((a.grandTotal || 0) - (b.grandTotal || 0)) * factor;
    }
    if (sortConfig.key === "client") {
      const ca = a.clientDetails?.companyName || a.clientDetails?.clientName || "";
      const cb = b.clientDetails?.companyName || b.clientDetails?.clientName || "";
      return ca.localeCompare(cb) * factor;
    }
    return String(a[sortConfig.key] || "").localeCompare(String(b[sortConfig.key] || "")) * factor;
  });

  const allSelected =
    recentRows.length > 0 && selectedIds.length === recentRows.length;

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : recentRows.map((inv) => inv._id));
  };

  const toggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="dash-card table-card">
      <div className="dash-card-header">
        <h3>Recent Invoices</h3>
        <button
          type="button"
          className="card-icon-btn"
          onClick={() => navigate("/invoices")}
          title="View all invoices"
          aria-label="Open invoice history"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      {sortedRows.length === 0 ? (
        <div className="module-empty-cell">
          No invoices found yet. Create your first invoice to see recent billing activity.
        </div>
      ) : (
        <div className="table-scroll">
          <table className="products-table">
            <thead>
              <tr>
                <th className="checkbox-col">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all recent invoices"
                  />
                </th>
                <th>
                  <button
                    type="button"
                    className="sort-header-btn"
                    onClick={() => handleSort("invoiceNumber")}
                  >
                    Invoice No <ArrowUpDown size={13} />
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="sort-header-btn"
                    onClick={() => handleSort("client")}
                  >
                    Client <ArrowUpDown size={13} />
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="sort-header-btn"
                    onClick={() => handleSort("grandTotal")}
                  >
                    Amount <ArrowUpDown size={13} />
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="sort-header-btn"
                    onClick={() => handleSort("status")}
                  >
                    Status <ArrowUpDown size={13} />
                  </button>
                </th>
              </tr>
            </thead>

            <tbody>
              {sortedRows.map((inv) => {
                const isChecked = selectedIds.includes(inv._id);
                const clientLabel =
                  inv.clientDetails?.companyName ||
                  inv.clientDetails?.clientName ||
                  "Client";

                return (
                  <tr
                    key={inv._id}
                    className={isChecked ? "selected-row" : ""}
                  >
                    <td className="checkbox-col">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleRow(inv._id)}
                        aria-label={`Select ${inv.invoiceNumber}`}
                      />
                    </td>
                    <td className="product-id-cell">{inv.invoiceNumber}</td>
                    <td>
                      <div className="product-name-cell">
                        <span className="product-thumb tone-emerald">
                          <FileText size={15} />
                        </span>
                        <div>
                          <span>{clientLabel}</span>
                          <div className="inv-preview-desc">
                            {formatDateShort(inv.invoiceDate)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="product-revenue-cell">
                      {formatMoney(inv.grandTotal)}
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default BestSellingTable;
