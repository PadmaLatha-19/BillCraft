import { useState } from "react";
import {
  Copy,
  X,
  Plus,
  Image as ImageIcon,
  Eye,
  Pencil,
  ChevronDown,
  ChevronUp,
  Search,
  Tag,
} from "lucide-react";
import {
  CURRENCIES,
  computeLineItem,
  formatMoney,
  numberToWords,
} from "../utils/invoiceHelpers";

function InvoiceLineItems({
  items,
  catalogProducts = [],
  currency,
  gstEnabled,
  gstMode,
  showHsnColumn,
  discountType,
  discountValue,
  summarizeQuantity,
  summaryCustomFields,
  signatureName,
  totals,
  onSelectProduct,
  onUpdateItem,
  onAddItem,
  onDuplicateItem,
  onRemoveItem,
  onToggleGst,
  onDiscountChange,
  onToggleSummarizeQuantity,
  onSummaryCustomFieldsChange,
  onSignatureChange,
}) {
  const [showDiscountEditor, setShowDiscountEditor] = useState(
    Number(discountValue) > 0
  );
  const [showWordsCard, setShowWordsCard] = useState(true);
  const [showSignatureInput, setShowSignatureInput] = useState(
    Boolean(signatureName)
  );
  const [expandedDescIds, setExpandedDescIds] = useState([]);

  const curr = CURRENCIES[currency] || CURRENCIES.INR;
  const taxType = gstMode === "IGST" ? "IGST" : "GST";

  const toggleDescription = (id) => {
    setExpandedDescIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleItemImage = (id, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateItem(id, "imageUrl", String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  };

  const addSummaryField = () => {
    onSummaryCustomFieldsChange([
      ...summaryCustomFields,
      { label: "Extra Charge", value: "" },
    ]);
  };

  return (
    <div className="invoice-items-section">
      {/* Green Header Table */}
      <div className="inv-table-wrap">
        <div
          className={`inv-table-head ${
            !gstEnabled
              ? "cols-no-gst"
              : gstMode === "IGST"
              ? "cols-igst"
              : "cols-cgst-sgst"
          } ${!showHsnColumn ? "no-hsn" : ""}`}
        >
          <span>Item</span>
          {showHsnColumn && <span>HSN/SAC</span>}
          {gstEnabled && <span>GST Rate</span>}
          <span>Quantity</span>
          <span>Rate</span>
          <span>Amount</span>
          {gstEnabled && gstMode === "CGST_SGST" && (
            <>
              <span>CGST</span>
              <span>SGST</span>
            </>
          )}
          {gstEnabled && gstMode === "IGST" && <span>IGST</span>}
          <span>Total</span>
        </div>

        <div className="inv-rows-list">
          {items.map((item, idx) => {
            const calc = computeLineItem(item, gstEnabled, taxType);
            const showDesc =
              expandedDescIds.includes(item.id) || Boolean(item.description);
            const isCatalogLinked = Boolean(item.productId);

            return (
              <div className="inv-line-card" key={item.id}>
                <div className="inv-line-top">
                  <span className="inv-line-number">{idx + 1}.</span>
                  <div className="inv-line-actions">
                    <button
                      type="button"
                      className="inv-icon-btn"
                      onClick={() => onDuplicateItem(item)}
                      title="Duplicate line"
                      aria-label="Duplicate line"
                    >
                      <Copy size={15} />
                    </button>
                    {items.length > 1 && (
                      <button
                        type="button"
                        className="inv-icon-btn"
                        onClick={() => onRemoveItem(item.id)}
                        title="Remove line"
                        aria-label="Remove line"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {catalogProducts.length > 0 && (
                  <select
                    className="inv-input inv-catalog-select"
                    value={item.productId || ""}
                    onChange={(e) => onSelectProduct(item.id, e.target.value)}
                    aria-label={`Select catalog item for row ${idx + 1}`}
                  >
                    <option value="">
                      Custom / Manual Item (enter name &amp; price)
                    </option>
                    {catalogProducts.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.type}) — {formatMoney(p.price, currency)} ·{" "}
                        {p.gstRate ?? 0}% GST
                      </option>
                    ))}
                  </select>
                )}

                <div
                  className={`inv-line-grid ${
                    !gstEnabled
                      ? "cols-no-gst"
                      : gstMode === "IGST"
                      ? "cols-igst"
                      : "cols-cgst-sgst"
                  } ${!showHsnColumn ? "no-hsn" : ""}`}
                >
                  <div className="inv-cell-input-wrap">
                    <input
                      type="text"
                      className="inv-cell-input"
                      placeholder="Item Name"
                      value={item.name}
                      readOnly={isCatalogLinked}
                      onChange={(e) =>
                        onUpdateItem(item.id, "name", e.target.value)
                      }
                    />
                    {item.name && !isCatalogLinked && (
                      <button
                        type="button"
                        className="inv-clear-cell"
                        onClick={() => onUpdateItem(item.id, "name", "")}
                        aria-label="Clear item name"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>

                  {showHsnColumn && (
                    <div className="inv-cell-input-wrap">
                      <span className="inv-cell-prefix">#</span>
                      <input
                        type="text"
                        className="inv-cell-input"
                        placeholder="HSN"
                        value={item.hsn}
                        readOnly={isCatalogLinked}
                        onChange={(e) =>
                          onUpdateItem(item.id, "hsn", e.target.value)
                        }
                      />
                      <Search size={13} className="inv-cell-suffix-icon" />
                    </div>
                  )}

                  {gstEnabled && (
                    <div className="inv-cell-input-wrap">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        className="inv-cell-input"
                        value={item.gstRate}
                        readOnly={isCatalogLinked}
                        onChange={(e) =>
                          onUpdateItem(item.id, "gstRate", e.target.value)
                        }
                      />
                      <span className="inv-cell-suffix">%</span>
                    </div>
                  )}

                  <div className="inv-cell-input-wrap">
                    <input
                      type="number"
                      min="0.001"
                      step="any"
                      className="inv-cell-input"
                      value={item.quantity}
                      onChange={(e) =>
                        onUpdateItem(item.id, "quantity", e.target.value)
                      }
                    />
                  </div>

                  <div className="inv-cell-input-wrap">
                    <span className="inv-cell-prefix">{curr.symbol}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="inv-cell-input"
                      value={item.rate}
                      readOnly={isCatalogLinked}
                      title={
                        isCatalogLinked
                          ? "Catalog product prices are locked to MongoDB product rates"
                          : undefined
                      }
                      onChange={(e) =>
                        onUpdateItem(item.id, "rate", e.target.value)
                      }
                    />
                  </div>

                  <div className="inv-cell-readonly">
                    {formatMoney(calc.amount, currency)}
                  </div>

                  {gstEnabled && gstMode === "CGST_SGST" && (
                    <>
                      <div className="inv-cell-readonly">
                        {formatMoney(calc.cgst, currency)}
                      </div>
                      <div className="inv-cell-readonly">
                        {formatMoney(calc.sgst, currency)}
                      </div>
                    </>
                  )}

                  {gstEnabled && gstMode === "IGST" && (
                    <div className="inv-cell-readonly">
                      {formatMoney(calc.igst, currency)}
                    </div>
                  )}

                  <div className="inv-cell-readonly inv-cell-total">
                    {formatMoney(calc.total, currency)}
                  </div>
                </div>

                {showDesc && (
                  <div className="inv-desc-box">
                    <textarea
                      rows={2}
                      className="inv-input"
                      placeholder="Add item description or specifications..."
                      value={item.description}
                      onChange={(e) =>
                        onUpdateItem(item.id, "description", e.target.value)
                      }
                    />
                  </div>
                )}

                {item.imageUrl && (
                  <div className="inv-item-img-preview">
                    <img src={item.imageUrl} alt={item.name || "Item"} />
                    <button
                      type="button"
                      className="inv-mini-remove"
                      onClick={() => onUpdateItem(item.id, "imageUrl", "")}
                    >
                      Remove image
                    </button>
                  </div>
                )}

                <div className="inv-line-sub-actions">
                  <button
                    type="button"
                    className="inv-sub-btn"
                    onClick={() => toggleDescription(item.id)}
                  >
                    <Plus size={14} />
                    <span>{showDesc ? "Hide Description" : "Add Description"}</span>
                  </button>

                  <label className="inv-sub-btn inv-upload-label">
                    <ImageIcon size={14} />
                    <span>Add Image</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      hidden
                      onChange={(e) =>
                        handleItemImage(item.id, e.target.files?.[0])
                      }
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className="inv-add-line-btn"
        onClick={onAddItem}
      >
        <Plus size={16} />
        <span>Add New Line</span>
      </button>

      {/* Right-aligned Summary, Words & Signature */}
      <div className="inv-totals-column">
        <div className="inv-summary-card">
          <div className="inv-visible-header">
            <span>Visible in Invoice</span>
            <Eye size={16} />
          </div>

          <div className="inv-summary-row">
            <span>Amount</span>
            <strong>{formatMoney(totals.subtotal, currency)}</strong>
          </div>

          {gstEnabled && (
            <>
              <div className="inv-summary-row">
                <span className="inv-summary-label-icon">
                  GST
                  <Pencil size={13} />
                </span>
                <span className="inv-summary-tax-val">
                  <strong>{formatMoney(totals.totalTax, currency)}</strong>
                  <button
                    type="button"
                    className="inv-mini-remove"
                    onClick={() => onToggleGst(false)}
                    title="Disable GST for preview"
                    aria-label="Disable GST"
                  >
                    <X size={14} />
                  </button>
                </span>
              </div>

              {gstMode === "CGST_SGST" ? (
                <>
                  <div className="inv-summary-row inv-summary-subrow">
                    <span>SGST</span>
                    <span>{formatMoney(totals.sgst, currency)}</span>
                  </div>
                  <div className="inv-summary-row inv-summary-subrow">
                    <span>CGST</span>
                    <span>{formatMoney(totals.cgst, currency)}</span>
                  </div>
                </>
              ) : (
                <div className="inv-summary-row inv-summary-subrow">
                  <span>IGST</span>
                  <span>{formatMoney(totals.totalTax, currency)}</span>
                </div>
              )}
            </>
          )}

          {totals.discountAmount > 0 && (
            <div className="inv-summary-row inv-summary-subrow">
              <span>Discount</span>
              <span>-{formatMoney(totals.discountAmount, currency)}</span>
            </div>
          )}

          <button
            type="button"
            className="inv-text-action"
            onClick={() => setShowDiscountEditor((prev) => !prev)}
          >
            <Tag size={14} />
            <span>Add Discounts</span>
            <ChevronDown size={14} />
          </button>

          {showDiscountEditor && (
            <div className="inv-discount-editor">
              <select
                className="inv-input"
                value={discountType}
                onChange={(e) => onDiscountChange(e.target.value, discountValue)}
              >
                <option value="fixed">Flat ({curr.symbol})</option>
                <option value="percentage">Percentage (%)</option>
              </select>
              <input
                type="number"
                min="0"
                className="inv-input"
                placeholder="0"
                value={discountValue}
                onChange={(e) => onDiscountChange(discountType, e.target.value)}
              />
            </div>
          )}

          <label className="inv-checkbox-row">
            <input
              type="checkbox"
              checked={summarizeQuantity}
              onChange={(e) => onToggleSummarizeQuantity(e.target.checked)}
            />
            <span>Summarize Total Quantity</span>
          </label>

          {summarizeQuantity && (
            <div className="inv-summary-row inv-summary-subrow">
              <span>Total Quantity</span>
              <strong>{totals.totalQuantity}</strong>
            </div>
          )}

          {summaryCustomFields.map((cf, idx) => (
            <div className="inv-custom-row" key={idx}>
              <input
                type="text"
                className="inv-input"
                value={cf.label}
                onChange={(e) => {
                  const next = summaryCustomFields.map((f, i) =>
                    i === idx ? { ...f, label: e.target.value } : f
                  );
                  onSummaryCustomFieldsChange(next);
                }}
              />
              <input
                type="text"
                className="inv-input"
                placeholder="Value"
                value={cf.value}
                onChange={(e) => {
                  const next = summaryCustomFields.map((f, i) =>
                    i === idx ? { ...f, value: e.target.value } : f
                  );
                  onSummaryCustomFieldsChange(next);
                }}
              />
              <button
                type="button"
                className="inv-mini-remove"
                onClick={() =>
                  onSummaryCustomFieldsChange(
                    summaryCustomFields.filter((_, i) => i !== idx)
                  )
                }
              >
                <X size={14} />
              </button>
            </div>
          ))}

          <div className="inv-grand-total-row">
            <span>Total ({currency})</span>
            <strong>{formatMoney(totals.grandTotal, currency)}</strong>
          </div>

          <button
            type="button"
            className="inv-text-action"
            onClick={addSummaryField}
          >
            <Plus size={14} />
            <span>Add Custom Fields</span>
          </button>
        </div>

        {/* Total in words */}
        <div className="inv-words-card">
          <button
            type="button"
            className="inv-words-toggle"
            onClick={() => setShowWordsCard((prev) => !prev)}
          >
            <span>Visible in Invoice</span>
            {showWordsCard ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showWordsCard && (
            <div className="inv-words-body">
              <span className="inv-words-label">Total (in words)</span>
              <p className="inv-words-text">
                {numberToWords(totals.grandTotal, currency)}
              </p>
            </div>
          )}
        </div>

        {/* Signature */}
        <div className="inv-signature-wrap">
          {showSignatureInput ? (
            <div className="inv-signature-box">
              <input
                type="text"
                className="inv-input"
                placeholder="Type authorized signatory name"
                value={signatureName}
                onChange={(e) => onSignatureChange(e.target.value)}
              />
              <button
                type="button"
                className="inv-mini-remove"
                onClick={() => {
                  onSignatureChange("");
                  setShowSignatureInput(false);
                }}
                aria-label="Remove signature"
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="inv-signature-btn"
              onClick={() => setShowSignatureInput(true)}
            >
              <Pencil size={14} />
              <span>Add Signature</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default InvoiceLineItems;
