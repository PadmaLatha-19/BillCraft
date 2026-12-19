import api from "./api";

export async function createQuotation(quotationData) {
  const { data } = await api.post("/quotations", quotationData);
  return data;
}

export async function getQuotations(params = {}) {
  const { data } = await api.get("/quotations", { params });
  return data;
}

export async function getQuotationById(id) {
  const { data } = await api.get(`/quotations/${id}`);
  return data;
}

export async function updateQuotation(id, quotationData) {
  const { data } = await api.put(`/quotations/${id}`, quotationData);
  return data;
}

export async function updateQuotationStatus(id, status) {
  const { data } = await api.patch(`/quotations/${id}/status`, { status });
  return data;
}

export async function convertQuotationToInvoice(id, payload = {}) {
  const { data } = await api.post(`/quotations/${id}/convert`, payload);
  return data;
}

export async function deleteQuotation(id) {
  const { data } = await api.delete(`/quotations/${id}`);
  return data;
}
