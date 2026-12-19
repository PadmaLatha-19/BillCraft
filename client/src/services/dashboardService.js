import { getInvoices } from "./invoiceService";
import { getClients } from "./clientService";
import { getProducts } from "./productService";
import { getQuotations } from "./quotationService";
import { getUpcomingRecurringInvoices } from "./recurringInvoiceService";

/**
 * Aggregates dashboard analytics from existing backend API endpoints.
 * No dedicated /api/dashboard endpoint exists on the backend yet.
 */
export async function getDashboardSummary() {
  const [invoicesRes, clientsRes, productsRes, quotationsRes, upcomingRes] =
    await Promise.all([
      getInvoices(),
      getClients(),
      getProducts(),
      getQuotations(),
      getUpcomingRecurringInvoices(),
    ]);

  const invoices = invoicesRes.invoices || [];
  const clients = clientsRes.clients || [];
  const products = productsRes.products || [];
  const quotations = quotationsRes.quotations || [];
  const upcomingRecurring = upcomingRes.upcoming || [];

  const statusBreakdown = {
    draft: 0,
    sent: 0,
    paid: 0,
    partially_paid: 0,
    overdue: 0,
    cancelled: 0,
  };

  let totalBilled = 0;
  let totalCollected = 0;
  let outstandingAmount = 0;

  for (const inv of invoices) {
    if (statusBreakdown[inv.status] !== undefined) {
      statusBreakdown[inv.status] += 1;
    }
    if (inv.status !== "cancelled") {
      totalBilled += Number(inv.grandTotal) || 0;
      totalCollected += Number(inv.amountPaid) || 0;
      outstandingAmount += Number(inv.balanceDue) || 0;
    }
  }

  return {
    metrics: {
      totalBilled,
      totalCollected,
      outstandingAmount,
      totalInvoices: invoices.length,
      totalClients: clients.length,
      totalProducts: products.length,
      totalQuotations: quotations.length,
      upcomingRecurringCount: upcomingRecurring.length,
    },
    statusBreakdown,
    recentInvoices: invoices.slice(0, 5),
    upcomingRecurring,
  };
}
