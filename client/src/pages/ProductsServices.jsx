import { useEffect, useMemo, useState } from "react";
import { Search, Plus, Pencil, Trash2, X } from "lucide-react";
import * as productService from "../services/productService";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";
import ConfirmDialog from "../components/ConfirmDialog";

const EMPTY_FORM = {
  name: "",
  description: "",
  type: "product",
  price: "",
  unit: "Piece",
  hsnSac: "",
  gstRate: "18",
  isActive: true,
};

function ProductsServices() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    productService
      .getProducts()
      .then((res) => {
        if (!active) return;
        setItems(res.products || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load products and services.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name || "",
      description: item.description || "",
      type: item.type || "product",
      price: String(item.price ?? ""),
      unit: item.unit || "Piece",
      hsnSac: item.hsnSac || "",
      gstRate: String(item.gstRate ?? 18),
      isActive: item.isActive !== false,
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim() || form.price === "") {
      setError("Name and price are required.");
      return;
    }

    const numericPrice = Number(form.price);
    const numericGst = Number(form.gstRate || 0);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Price must be a valid non-negative number.");
      return;
    }

    if (!Number.isFinite(numericGst) || numericGst < 0 || numericGst > 100) {
      setError("GST rate must be between 0 and 100.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        type: form.type,
        price: numericPrice,
        unit: form.unit.trim() || "Piece",
        hsnSac: form.hsnSac.trim(),
        gstRate: numericGst,
        isActive: form.isActive,
      };

      if (editingId) {
        const res = await productService.updateProduct(editingId, payload);
        setItems((prev) =>
          prev.map((item) => (item._id === editingId ? res.product : item))
        );
        setSuccess("Catalog item updated successfully.");
      } else {
        const res = await productService.createProduct(payload);
        setItems((prev) => [res.product, ...prev]);
        setSuccess("Catalog item created successfully.");
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Unable to save catalog item.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item) => {
    setError("");
    try {
      const res = await productService.updateProduct(item._id, {
        isActive: item.isActive === false,
      });
      setItems((prev) =>
        prev.map((entry) => (entry._id === item._id ? res.product : entry))
      );
      setSuccess(
        `${res.product.name} marked as ${
          res.product.isActive ? "Active" : "Inactive"
        }.`
      );
    } catch (err) {
      setError(err.message || "Unable to update item status.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await productService.deleteProduct(deleteTarget._id);
      setItems((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setSuccess(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Unable to delete catalog item.");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "All" && item.type !== typeFilter) return false;
      if (!term) return true;
      return (
        (item.name || "").toLowerCase().includes(term) ||
        (item.hsnSac || "").toLowerCase().includes(term) ||
        (item.description || "").toLowerCase().includes(term)
      );
    });
  }, [items, search, typeFilter]);

  return (
    <div className="module-page">
      <div className="module-toolbar">
        <div className="module-toolbar-left">
          <div className="module-search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search products or services..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="module-filter-tabs">
            {[
              { label: "All", value: "All" },
              { label: "Product", value: "product" },
              { label: "Service", value: "service" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                className={`module-tab-btn ${
                  typeFilter === tab.value ? "active" : ""
                }`}
                onClick={() => setTypeFilter(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          <span>{showForm ? "Cancel" : "Add Item"}</span>
        </button>
      </div>

      <FeedbackBanner
        type="success"
        message={success}
        onDismiss={() => setSuccess("")}
      />
      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError("")}
      />

      {showForm && (
        <form className="module-card module-inline-form" onSubmit={handleSubmit}>
          <div className="module-card-head">
            <h3>{editingId ? "Edit Catalog Item" : "New Product or Service"}</h3>
          </div>
          <div className="module-form-grid">
            <input
              type="text"
              placeholder="Item / Service Name *"
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              required
            />
            <select
              value={form.type}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, type: e.target.value }))
              }
            >
              <option value="product">Product</option>
              <option value="service">Service</option>
            </select>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Unit Price *"
              value={form.price}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, price: e.target.value }))
              }
              required
            />
            <input
              type="text"
              placeholder="Unit (e.g. Piece, Hour, Month)"
              value={form.unit}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, unit: e.target.value }))
              }
            />
            <input
              type="text"
              placeholder="HSN / SAC"
              value={form.hsnSac}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, hsnSac: e.target.value }))
              }
            />
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              placeholder="GST Rate %"
              value={form.gstRate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, gstRate: e.target.value }))
              }
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
            />
            <label className="inv-checkbox-row">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
              />
              <span>Active in catalog</span>
            </label>
          </div>
          <div className="module-form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                ? "Update Item"
                : "Save Item"}
            </button>
          </div>
        </form>
      )}

      <div className="module-card module-table-card">
        {loading ? (
          <LoadingState message="Loading products and services..." />
        ) : (
          <div className="table-scroll">
            <table className="module-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Unit</th>
                  <th>HSN / SAC</th>
                  <th>Price</th>
                  <th>GST</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.name}</strong>
                      {item.description && (
                        <div className="inv-preview-desc">{item.description}</div>
                      )}
                    </td>
                    <td>
                      <span className="module-pill pill-draft">
                        {item.type === "service" ? "Service" : "Product"}
                      </span>
                    </td>
                    <td>{item.unit || "Piece"}</td>
                    <td>{item.hsnSac || "—"}</td>
                    <td className="module-amount-cell">
                      ₹
                      {Number(item.price || 0).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td>{item.gstRate ?? 0}%</td>
                    <td>
                      <button
                        type="button"
                        className={`module-pill ${
                          item.isActive !== false
                            ? "pill-accepted"
                            : "pill-paused"
                        }`}
                        style={{ border: "none", cursor: "pointer" }}
                        onClick={() => handleToggleActive(item)}
                        title="Toggle active status"
                      >
                        {item.isActive !== false ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td>
                      <div className="module-row-actions">
                        <button
                          type="button"
                          className="module-icon-btn"
                          onClick={() => openEditForm(item)}
                          aria-label={`Edit ${item.name}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="module-icon-btn danger"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="module-empty-cell">
                      {items.length === 0
                        ? "No products or services found. Add your first item above."
                        : "No catalog items match your filter."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Catalog Item"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete Item"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default ProductsServices;
