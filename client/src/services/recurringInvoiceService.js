import api from "./api";

export async function createRecurringInvoice(recurringData) {
  const { data } = await api.post("/recurring-invoices", recurringData);
  return data;
}

export async function getRecurringInvoices(params = {}) {
  const { data } = await api.get("/recurring-invoices", { params });
  return data;
}

export async function getUpcomingRecurringInvoices(params = {}) {
  const { data } = await api.get("/recurring-invoices/upcoming", { params });
  return data;
}

export async function getRecurringInvoiceById(id) {
  const { data } = await api.get(`/recurring-invoices/${id}`);
  return data;
}

export async function updateRecurringInvoice(id, recurringData) {
  const { data } = await api.put(`/recurring-invoices/${id}`, recurringData);
  return data;
}

export async function updateRecurringInvoiceStatus(id, status) {
  const { data } = await api.patch(`/recurring-invoices/${id}/status`, {
    status,
  });
  return data;
}

export async function generateInvoiceFromRecurring(id) {
  const { data } = await api.post(`/recurring-invoices/${id}/generate`);
  return data;
}

export async function deleteRecurringInvoice(id) {
  const { data } = await api.delete(`/recurring-invoices/${id}`);
  return data;
}
