const crypto = require("crypto");
const RecurringInvoice = require("../models/RecurringInvoice");

const buildCandidateNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    const uniqueCode = crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase();

    return `REC-${year}${month}-${uniqueCode}`;
};

const generateRecurringInvoiceNumber = async (userId) => {
    const maxAttempts = 10;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const candidate = buildCandidateNumber();
        const existing = await RecurringInvoice.exists({
            userId,
            recurringInvoiceNumber: candidate
        });

        if (!existing) {
            return candidate;
        }
    }

    throw new Error("Unable to generate a unique recurring invoice number");
};

module.exports = generateRecurringInvoiceNumber;
