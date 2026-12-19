

const crypto = require("crypto");

const generateInvoiceNumber = () => {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    const uniqueCode = crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase();

    return `INV-${year}${month}-${uniqueCode}`;
};

module.exports = generateInvoiceNumber;
