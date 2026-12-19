import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Mail,
  Phone,
  MapPin,
  Building2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import * as clientService from "../services/clientService";
import * as invoiceService from "../services/invoiceService";
import LoadingState from "../components/LoadingState";
import FeedbackBanner from "../components/FeedbackBanner";
import ConfirmDialog from "../components/ConfirmDialog";

const EMPTY_FORM = {
  clientName: "",
  companyName: "",
  email: "",
  phone: "",
  gstin: "",
  address: "",
};

function Clients() {
  const [clients, setClients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      clientService.getClients(),
      invoiceService.getInvoices().catch(() => ({ invoices: [] })),
    ])
      .then(([clientsRes, invoicesRes]) => {
        if (!active) return;
        setClients(clientsRes.clients || []);
        setInvoices(invoicesRes.invoices || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load clients.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const billedByClient = useMemo(() => {
    const totals = {};
    for (const inv of invoices) {
      if (inv.status === "cancelled") continue;
      const cid =
        typeof inv.clientId === "object" ? inv.clientId?._id : inv.clientId;
      if (!cid) continue;
      totals[cid] = (totals[cid] || 0) + (Number(inv.grandTotal) || 0);
    }
    return totals;
  }, [invoices]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (client) => {
    setEditingId(client._id);
    setForm({
      clientName: client.clientName || "",
      companyName: client.companyName || "",
      email: client.email || "",
      phone: client.phone || "",
      gstin: client.gstin || "",
      address: client.address || "",
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.clientName.trim()) {
      setError("Client name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clientName: form.clientName.trim(),
        companyName: form.companyName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        gstin: form.gstin.trim().toUpperCase(),
        address: form.address.trim(),
      };

      if (editingId) {
        const res = await clientService.updateClient(editingId, payload);
        setClients((prev) =>
          prev.map((c) => (c._id === editingId ? res.client : c))
        );
        setSuccess("Client updated successfully.");
      } else {
        const res = await clientService.createClient(payload);
        setClients((prev) => [res.client, ...prev]);
        setSuccess("Client added successfully.");
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Unable to save client.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      await clientService.deleteClient(deleteTarget._id);
      setClients((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setSuccess(`Deleted client "${deleteTarget.clientName}".`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Unable to delete client.");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter((c) => {
      return (
        (c.clientName || "").toLowerCase().includes(term) ||
        (c.companyName || "").toLowerCase().includes(term) ||
        (c.email || "").toLowerCase().includes(term) ||
        (c.address || "").toLowerCase().includes(term) ||
        (c.gstin || "").toLowerCase().includes(term)
      );
    });
  }, [clients, search]);

  return (
    <div className="module-page">
      <div className="module-toolbar">
        <div className="module-search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search clients by name, company, email, or GSTIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          <span>{showForm ? "Cancel" : "Add Client"}</span>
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
            <h3>{editingId ? "Edit Client" : "New Client"}</h3>
          </div>
          <div className="module-form-grid">
            <input
              type="text"
              placeholder="Client Name *"
              value={form.clientName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, clientName: e.target.value }))
              }
              required
            />
            <input
              type="text"
              placeholder="Company Name"
              value={form.companyName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, companyName: e.target.value }))
              }
            />
            <input
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
            />
            <input
              type="tel"
              placeholder="Phone Number"
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: e.target.value }))
              }
            />
            <input
              type="text"
              placeholder="GSTIN"
              value={form.gstin}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, gstin: e.target.value }))
              }
            />
            <input
              type="text"
              placeholder="Billing Address"
              value={form.address}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, address: e.target.value }))
              }
            />
          </div>
          <div className="module-form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                ? "Update Client"
                : "Save Client"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingState message="Loading clients..." />
      ) : filtered.length === 0 ? (
        <div className="module-card module-empty-cell">
          {clients.length === 0
            ? "No clients added yet. Click Add Client to create your first customer."
            : "No clients match your search."}
        </div>
      ) : (
        <div className="module-cards-grid">
          {filtered.map((c) => {
            const totalBilled = billedByClient[c._id] || 0;
            return (
              <div className="module-card client-item-card" key={c._id}>
                <div className="client-card-top">
                  <div className="client-avatar">
                    {(c.clientName || "CL").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="client-card-title">
                    <h3>{c.clientName}</h3>
                    {c.gstin && <span>GSTIN: {c.gstin}</span>}
                  </div>
                  <div className="module-row-actions">
                    <button
                      type="button"
                      className="module-icon-btn"
                      onClick={() => openEditForm(c)}
                      aria-label={`Edit ${c.clientName}`}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="module-icon-btn danger"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Delete ${c.clientName}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="client-card-meta">
                  {c.companyName && (
                    <span>
                      <Building2 size={14} /> {c.companyName}
                    </span>
                  )}
                  {c.email && (
                    <span>
                      <Mail size={14} /> {c.email}
                    </span>
                  )}
                  {c.phone && (
                    <span>
                      <Phone size={14} /> {c.phone}
                    </span>
                  )}
                  {c.address && (
                    <span>
                      <MapPin size={14} /> {c.address}
                    </span>
                  )}
                </div>

                <div className="client-card-footer">
                  <span>Total Billed</span>
                  <strong>
                    ₹{totalBilled.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Client"
        message={`Are you sure you want to delete "${deleteTarget?.clientName}"? Existing invoice snapshots will remain intact.`}
        confirmLabel="Delete Client"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default Clients;
