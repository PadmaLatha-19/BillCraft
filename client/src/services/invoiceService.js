import api from "./api";

export async function createInvoice(invoiceData) {
  const { data } = await api.post("/invoices", invoiceData);
  return data;
}

export async function getInvoices(params = {}) {
  const { data } = await api.get("/invoices", { params });
  return data;
}

export async function getInvoiceById(id) {
  const { data } = await api.get(`/invoices/${id}`);
  return data;
}

export async function updateInvoice(id, invoiceData) {
  const { data } = await api.put(`/invoices/${id}`, invoiceData);
  return data;
}

export async function updateInvoiceStatus(id, status) {
  const { data } = await api.patch(`/invoices/${id}/status`, { status });
  return data;
}

export async function deleteInvoice(id) {
  const { data } = await api.delete(`/invoices/${id}`);
  return data;
}
