import { ArrowLeft, Download, CheckCircle2 } from "lucide-react";
import {
  computeLineItem,
  formatDateShort,
  formatMoney,
  numberToWords,
  generateInvoicePdf,
} from "../utils/invoiceHelpers";

function InvoicePreviewStep({ invoice, onBackToEdit, savedMessage }) {
  const currency = invoice.currency || "INR";
  const invoiceNo = invoice.invoiceNumber || invoice.invoiceNo || "Draft";
  const invoiceDate = formatDateShort(invoice.invoiceDate);
  const dueDate = invoice.dueDate ? formatDateShort(invoice.dueDate) : "";

  const sender = invoice.businessProfile || invoice.sender || {};
  const client = invoice.clientDetails || invoice.client || {};
  const items = invoice.items || [];
  const taxType = invoice.taxType || "GST";

  const totals = invoice.totals || {
    subtotal: invoice.subtotal ?? 0,
    discountAmount: invoice.totalDiscount ?? 0,
    cgst: invoice.taxSummary?.cgst ?? 0,
    sgst: invoice.taxSummary?.sgst ?? 0,
    igst: invoice.taxSummary?.igst ?? 0,
    totalTax: invoice.taxSummary?.totalTax ?? 0,
    grandTotal: invoice.grandTotal ?? 0,
  };

  return (
    <div className="invoice-paper invoice-preview-card">
      {savedMessage && (
        <div className="dashboard-notice">
          <span className="inv-saved-msg">
            <CheckCircle2 size={16} />
            {savedMessage}
          </span>
        </div>
      )}

      <div className="inv-preview-topbar">
        <div>
          <span className="inv-preview-badge">
            {invoice.status
              ? `Invoice (${invoice.status})`
              : "Live Invoice Preview"}
          </span>
          <h2>{invoice.title || "Invoice"}</h2>
          <p>
            No: <strong>{invoiceNo}</strong> · Date: <strong>{invoiceDate}</strong>
            {dueDate && dueDate !== "—" ? ` · Due: ${dueDate}` : ""}
          </p>
        </div>

        {(sender.logo || invoice.logoUrl) && (
          <img
            src={sender.logo || invoice.logoUrl}
            alt="Business Logo"
            className="inv-preview-logo"
          />
        )}
      </div>

      <div className="inv-preview-parties">
        <div className="inv-preview-party-box">
          <h4>Billed By</h4>
          <strong>{sender.businessName || "Your Business"}</strong>
          {sender.address && <p>{sender.address}</p>}
          {sender.phone && <p>Phone: {sender.phone}</p>}
          {sender.gstin && <p>GSTIN: {sender.gstin}</p>}
          {sender.email && <p>Email: {sender.email}</p>}
        </div>

        <div className="inv-preview-party-box">
          <h4>Billed To</h4>
          <strong>
            {client.companyName || client.clientName || client.businessName || "Client"}
          </strong>
          {client.clientName && client.companyName && (
            <p>Attn: {client.clientName}</p>
          )}
          {client.address && <p>{client.address}</p>}
          {client.phone && <p>Phone: {client.phone}</p>}
          {client.gstin && <p>GSTIN: {client.gstin}</p>}
          {client.email && <p>Email: {client.email}</p>}
        </div>
      </div>

      <div className="table-scroll">
        <table className="inv-preview-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Tax</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const rate = Number(item.unitPrice ?? item.rate ?? 0);
              const calc = computeLineItem(item, true, taxType);
              const taxVal =
                item.taxAmount !== undefined ? item.taxAmount : calc.tax;
              const lineTotalVal =
                item.lineTotal !== undefined ? item.lineTotal : calc.total;

              return (
                <tr key={item.id || `${idx}-${item.productName || item.name}`}>
                  <td>{idx + 1}</td>
                  <td>
                    <strong>{item.productName || item.name || "Untitled Item"}</strong>
                    {item.description && (
                      <div className="inv-preview-desc">{item.description}</div>
                    )}
                  </td>
                  <td>{item.quantity}</td>
                  <td>{formatMoney(rate, currency)}</td>
                  <td>{formatMoney(taxVal, currency)}</td>
                  <td>
                    <strong>{formatMoney(lineTotalVal, currency)}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="inv-preview-summary">
        <div>
          <span className="inv-words-label">Total (in words)</span>
          <p className="inv-words-text">
            {numberToWords(totals.grandTotal, currency)}
          </p>
          {invoice.paymentTerms && (
            <p className="inv-preview-meta-note">
              <strong>Payment Terms:</strong> {invoice.paymentTerms}
            </p>
          )}
          {invoice.notes && (
            <p className="inv-preview-meta-note">
              <strong>Notes:</strong> {invoice.notes}
            </p>
          )}
          {invoice.terms && (
            <p className="inv-preview-meta-note">
              <strong>Terms:</strong> {invoice.terms}
            </p>
          )}
        </div>

        <div className="inv-preview-totals">
          <div className="inv-summary-row">
            <span>Subtotal</span>
            <strong>{formatMoney(totals.subtotal, currency)}</strong>
          </div>
          {totals.discountAmount > 0 && (
            <div className="inv-summary-row">
              <span>Discount</span>
              <span>-{formatMoney(totals.discountAmount, currency)}</span>
            </div>
          )}
          {totals.totalTax > 0 && (
            <div className="inv-summary-row">
              <span>{taxType === "IGST" ? "IGST" : "CGST + SGST"}</span>
              <strong>{formatMoney(totals.totalTax, currency)}</strong>
            </div>
          )}
          <div className="inv-grand-total-row">
            <span>Total ({currency})</span>
            <strong>{formatMoney(totals.grandTotal, currency)}</strong>
          </div>
          {invoice.signatureName && (
            <p className="inv-preview-sign">
              Authorized Signatory: {invoice.signatureName}
            </p>
          )}
        </div>
      </div>

      <div className="inv-preview-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onBackToEdit}
        >
          <ArrowLeft size={16} />
          <span>Back to Edit Details</span>
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => generateInvoicePdf(invoice)}
        >
          <Download size={16} />
          <span>Download PDF</span>
        </button>
      </div>
    </div>
  );
}

export default InvoicePreviewStep;
