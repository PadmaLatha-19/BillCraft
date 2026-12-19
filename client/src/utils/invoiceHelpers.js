import { jsPDF } from "jspdf";

export const CURRENCIES = {
  INR: {
    code: "INR",
    symbol: "₹",
    label: "Indian Rupee (INR, ₹)",
    majorSingular: "Rupee",
    majorPlural: "Rupees",
    minorSingular: "Paise",
    minorPlural: "Paise",
  },
  USD: {
    code: "USD",
    symbol: "$",
    label: "US Dollar (USD, $)",
    majorSingular: "Dollar",
    majorPlural: "Dollars",
    minorSingular: "Cent",
    minorPlural: "Cents",
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    label: "Euro (EUR, €)",
    majorSingular: "Euro",
    majorPlural: "Euros",
    minorSingular: "Cent",
    minorPlural: "Cents",
  },
  GBP: {
    code: "GBP",
    symbol: "£",
    label: "British Pound (GBP, £)",
    majorSingular: "Pound",
    majorPlural: "Pounds",
    minorSingular: "Pence",
    minorPlural: "Pence",
  },
};

export const COUNTRIES = [
  { name: "India", dialCode: "+91" },
  { name: "United States", dialCode: "+1" },
  { name: "United Kingdom", dialCode: "+44" },
  { name: "Canada", dialCode: "+1" },
  { name: "Australia", dialCode: "+61" },
];

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Delhi",
  "Gujarat",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
];

export function roundMoney(value) {
  return Math.round(((Number(value) || 0) + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value, currencyCode = "INR") {
  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  return `${curr.symbol}${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateShort(dateInput) {
  if (!dateInput) return "—";
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export function formatDateTimeLabel(dateInput) {
  if (!dateInput) return null;
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function toInputDate(dateInput) {
  if (!dateInput) return "";
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export function calculateOverdueDays(dueDateInput, referenceDate = new Date()) {
  if (!dueDateInput) return 0;
  const due = new Date(dueDateInput);
  if (Number.isNaN(due.getTime())) return 0;

  const dueUtc = Date.UTC(
    due.getUTCFullYear(),
    due.getUTCMonth(),
    due.getUTCDate()
  );
  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  return todayUtc > dueUtc
    ? Math.floor((todayUtc - dueUtc) / (1000 * 60 * 60 * 24))
    : 0;
}

export function computeLineItem(item, gstEnabled = true, taxType = "GST") {
  const qty = Math.max(0, Number(item.quantity) || 0);
  const rate = Math.max(0, Number(item.rate ?? item.unitPrice) || 0);
  const gstRate = gstEnabled ? Math.max(0, Number(item.gstRate) || 0) : 0;
  const amount = roundMoney(qty * rate);
  const tax = roundMoney((amount * gstRate) / 100);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (taxType === "IGST") {
    igst = tax;
  } else {
    cgst = roundMoney(tax / 2);
    sgst = roundMoney(tax - cgst);
  }

  const total = roundMoney(amount + tax);
  return { amount, tax, cgst, sgst, igst, total };
}

// Mirrors server/utils/invoiceCalculations.js for live editing preview.
export function computeInvoiceTotals(items, options = {}) {
  const {
    gstEnabled = true,
    taxType = "GST",
    discountType = "fixed",
    discountValue = 0,
  } = options;

  const subtotal = roundMoney(
    items.reduce((sum, item) => {
      const qty = Math.max(0, Number(item.quantity) || 0);
      const rate = Math.max(0, Number(item.rate ?? item.unitPrice) || 0);
      return sum + qty * rate;
    }, 0)
  );

  const rawDiscount = Math.max(0, Number(discountValue) || 0);
  const rawTotalDiscount =
    discountType === "percentage" || discountType === "percent"
      ? (subtotal * rawDiscount) / 100
      : rawDiscount;

  const totalDiscount = roundMoney(Math.min(Math.max(rawTotalDiscount, 0), subtotal));

  let taxableAmount = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  let totalQuantity = 0;

  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.rate ?? item.unitPrice) || 0);
    const lineSubtotal = qty * rate;
    const lineDiscount =
      subtotal > 0 ? (totalDiscount * lineSubtotal) / subtotal : 0;
    const lineTaxable = roundMoney(Math.max(lineSubtotal - lineDiscount, 0));
    const gstRate = gstEnabled ? Math.max(0, Number(item.gstRate) || 0) : 0;
    const lineTax = roundMoney((lineTaxable * gstRate) / 100);

    if (taxType === "IGST") {
      igst += lineTax;
    } else {
      const lineCgst = roundMoney(lineTax / 2);
      const lineSgst = roundMoney(lineTax - lineCgst);
      cgst += lineCgst;
      sgst += lineSgst;
    }

    taxableAmount += lineTaxable;
    totalQuantity += qty;
  }

  taxableAmount = roundMoney(taxableAmount);
  cgst = roundMoney(cgst);
  sgst = roundMoney(sgst);
  igst = roundMoney(igst);
  const totalTax = roundMoney(cgst + sgst + igst);
  const grandTotal = roundMoney(taxableAmount + totalTax);

  return {
    subtotal,
    discountAmount: totalDiscount,
    totalDiscount,
    taxableAmount,
    cgst,
    sgst,
    igst,
    totalTax,
    grandTotal,
    totalQuantity,
  };
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(num) {
  if (num === 0) return "";
  if (num < 20) return ONES[num];
  const t = Math.floor(num / 10);
  const o = num % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function integerToWords(num) {
  if (num === 0) return "Zero";
  let n = Math.floor(num);
  const parts = [];

  const crore = Math.floor(n / 10000000);
  if (crore > 0) {
    parts.push(`${integerToWords(crore)} Crore`);
    n %= 10000000;
  }

  const lakh = Math.floor(n / 100000);
  if (lakh > 0) {
    parts.push(`${twoDigitsToWords(lakh)} Lakh`);
    n %= 100000;
  }

  const thousand = Math.floor(n / 1000);
  if (thousand > 0) {
    parts.push(`${twoDigitsToWords(thousand)} Thousand`);
    n %= 1000;
  }

  const hundred = Math.floor(n / 100);
  if (hundred > 0) {
    parts.push(`${ONES[hundred]} Hundred`);
    n %= 100;
  }

  if (n > 0) {
    parts.push(twoDigitsToWords(n));
  }

  return parts.join(" ").trim();
}

export function numberToWords(amount, currencyCode = "INR") {
  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const rounded = Math.round((Number(amount) || 0) * 100) / 100;
  const whole = Math.floor(rounded);
  const fraction = Math.round((rounded - whole) * 100);

  const majorWord = whole === 1 ? curr.majorSingular : curr.majorPlural;
  const minorWord = fraction === 1 ? curr.minorSingular : curr.minorPlural;

  if (fraction === 0) {
    return `${integerToWords(whole)} ${majorWord} Only`;
  }

  return `${integerToWords(whole)} ${majorWord} And ${integerToWords(fraction)} ${minorWord} Only`;
}

export function generateInvoicePdf(invoice) {
  const doc = new jsPDF();
  const currency = invoice.currency || "INR";
  const invoiceNo = invoice.invoiceNumber || invoice.invoiceNo || "Invoice";
  const invoiceDate = formatDateShort(invoice.invoiceDate);
  const dueDate = invoice.dueDate ? formatDateShort(invoice.dueDate) : "";

  const sender = invoice.businessProfile || invoice.sender || {};
  const client = invoice.clientDetails || invoice.client || {};
  const items = invoice.items || [];
  const taxType = invoice.taxType || "GST";

  const totals = invoice.totals || {
    subtotal: invoice.subtotal || 0,
    discountAmount: invoice.totalDiscount || 0,
    cgst: invoice.taxSummary?.cgst || 0,
    sgst: invoice.taxSummary?.sgst || 0,
    igst: invoice.taxSummary?.igst || 0,
    totalTax: invoice.taxSummary?.totalTax || 0,
    grandTotal: invoice.grandTotal || 0,
  };

  // Top green header bar
  doc.setFillColor(20, 108, 83);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text(invoice.title || "Invoice", 14, 17);
  doc.setFontSize(10);
  doc.text(`Invoice No: ${invoiceNo}`, 138, 12);
  doc.text(`Date: ${invoiceDate}`, 138, 18);
  if (dueDate && dueDate !== "—") {
    doc.text(`Due: ${dueDate}`, 138, 24);
  }

  // Parties
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.text("Billed By:", 14, 40);
  doc.text("Billed To:", 112, 40);

  doc.setFontSize(10);
  const senderLines = [
    sender.businessName || "Your Business",
    sender.address,
    sender.phone ? `Phone: ${sender.phone}` : "",
    sender.gstin ? `GSTIN: ${sender.gstin}` : "",
    sender.email ? `Email: ${sender.email}` : "",
  ].filter(Boolean);

  const clientLines = [
    client.companyName || client.clientName || client.businessName || "Client",
    client.clientName && client.companyName ? `Attn: ${client.clientName}` : "",
    client.address,
    client.phone ? `Phone: ${client.phone}` : "",
    client.gstin ? `GSTIN: ${client.gstin}` : "",
    client.email ? `Email: ${client.email}` : "",
  ].filter(Boolean);

  senderLines.forEach((line, i) => doc.text(String(line), 14, 47 + i * 5));
  clientLines.forEach((line, i) => doc.text(String(line), 112, 47 + i * 5));

  // Table header
  let y = Math.max(47 + senderLines.length * 5, 47 + clientLines.length * 5) + 10;
  doc.setFillColor(20, 108, 83);
  doc.rect(14, y, 182, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text("#", 17, y + 6);
  doc.text("Item", 25, y + 6);
  doc.text("Qty", 98, y + 6);
  doc.text("Rate", 116, y + 6);
  doc.text("Tax", 142, y + 6);
  doc.text("Total", 168, y + 6);

  y += 14;
  doc.setTextColor(30, 41, 59);
  items.forEach((item, idx) => {
    const unitRate = Number(item.unitPrice ?? item.rate ?? 0);
    const lineTax =
      item.taxAmount !== undefined
        ? Number(item.taxAmount)
        : computeLineItem(item, true, taxType).tax;
    const lineTotal =
      item.lineTotal !== undefined
        ? Number(item.lineTotal)
        : computeLineItem(item, true, taxType).total;

    doc.text(`${idx + 1}.`, 17, y);
    doc.text(String(item.productName || item.name || "Item"), 25, y);
    doc.text(String(item.quantity), 98, y);
    doc.text(formatMoney(unitRate, currency), 116, y);
    doc.text(formatMoney(lineTax, currency), 142, y);
    doc.text(formatMoney(lineTotal, currency), 168, y);
    y += 7;

    if (item.description) {
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(8);
      doc.text(String(item.description).slice(0, 75), 25, y);
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(9);
      y += 6;
    }
  });

  // Totals
  y += 8;
  doc.setDrawColor(226, 232, 240);
  doc.line(120, y, 196, y);
  y += 7;
  doc.setFontSize(10);
  doc.text("Subtotal:", 124, y);
  doc.text(formatMoney(totals.subtotal, currency), 168, y);
  y += 6;

  if (totals.discountAmount > 0) {
    doc.text("Discount:", 124, y);
    doc.text(`-${formatMoney(totals.discountAmount, currency)}`, 168, y);
    y += 6;
  }

  if (totals.totalTax > 0) {
    if (taxType === "IGST") {
      doc.text("IGST:", 124, y);
      doc.text(formatMoney(totals.igst || totals.totalTax, currency), 168, y);
      y += 6;
    } else {
      doc.text("CGST:", 124, y);
      doc.text(formatMoney(totals.cgst || totals.totalTax / 2, currency), 168, y);
      y += 6;
      doc.text("SGST:", 124, y);
      doc.text(formatMoney(totals.sgst || totals.totalTax / 2, currency), 168, y);
      y += 6;
    }
  }

  doc.setFontSize(12);
  doc.text(`Total (${currency}):`, 124, y + 2);
  doc.text(formatMoney(totals.grandTotal, currency), 168, y + 2);

  y += 14;
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Total (in words): ${numberToWords(totals.grandTotal, currency)}`, 14, y);

  if (invoice.paymentTerms) {
    y += 8;
    doc.setTextColor(30, 41, 59);
    doc.text(`Payment Terms: ${invoice.paymentTerms}`, 14, y);
  }
  if (invoice.notes) {
    y += 7;
    doc.setTextColor(30, 41, 59);
    doc.text(`Notes: ${invoice.notes}`, 14, y);
  }

  doc.save(`${invoiceNo}.pdf`);
}
