

const roundMoney = value =>
    Math.round((value + Number.EPSILON) * 100) / 100;

const calculateInvoice = (items, discount = {}, taxType = "GST") => {
    const subtotal = roundMoney(
        items.reduce(
            (total, item) => total + item.quantity * item.unitPrice,
            0
        )
    );

    const discountType = discount.type || "fixed";
    const discountValue = Number(discount.value) || 0;

    let totalDiscount = 0;

    if (discountType === "percentage") {
        totalDiscount = subtotal * discountValue / 100;
    } else {
        totalDiscount = discountValue;
    }

    totalDiscount = roundMoney(
        Math.min(Math.max(totalDiscount, 0), subtotal)
    );

    let totalTaxable = 0;
    let totalCGST = 0;
    let totalSGST = 0;
    let totalIGST = 0;

    const calculatedItems = items.map(item => {
        const lineSubtotal = item.quantity * item.unitPrice;

        // Distribute invoice discount proportionally across items.
        const lineDiscount = subtotal > 0
            ? totalDiscount * lineSubtotal / subtotal
            : 0;

        const taxableAmount = roundMoney(
            Math.max(lineSubtotal - lineDiscount, 0)
        );

        const gstRate = Number(item.gstRate) || 0;

        const taxAmount = roundMoney(
            taxableAmount * gstRate / 100
        );

        let cgst = 0;
        let sgst = 0;
        let igst = 0;

        if (taxType === "IGST") {
            igst = taxAmount;
        } else {
            cgst = roundMoney(taxAmount / 2);
            sgst = roundMoney(taxAmount - cgst);
        }

        const lineTotal = roundMoney(taxableAmount + taxAmount);

        totalTaxable += taxableAmount;
        totalCGST += cgst;
        totalSGST += sgst;
        totalIGST += igst;

        return {
            ...item,
            taxableAmount,
            cgst,
            sgst,
            igst,
            taxAmount,
            lineTotal
        };
    });

    totalTaxable = roundMoney(totalTaxable);
    totalCGST = roundMoney(totalCGST);
    totalSGST = roundMoney(totalSGST);
    totalIGST = roundMoney(totalIGST);

    const totalTax = roundMoney(
        totalCGST + totalSGST + totalIGST
    );

    const grandTotal = roundMoney(totalTaxable + totalTax);

    return {
        items: calculatedItems,
        subtotal,
        totalDiscount,
        taxableAmount: totalTaxable,

        taxSummary: {
            cgst: totalCGST,
            sgst: totalSGST,
            igst: totalIGST,
            totalTax
        },

        grandTotal,
        amountPaid: 0,
        balanceDue: grandTotal
    };
};

module.exports = calculateInvoice;
