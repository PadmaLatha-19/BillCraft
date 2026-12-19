const crypto = require("crypto");
const Quotation = require("../models/Quotation");

const buildCandidateNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    const uniqueCode = crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase();

    return `QUO-${year}${month}-${uniqueCode}`;
};

const generateQuotationNumber = async (userId) => {
    const maxAttempts = 10;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const candidate = buildCandidateNumber();
        const existing = await Quotation.exists({
            userId,
            quotationNumber: candidate
        });

        if (!existing) {
            return candidate;
        }
    }

    throw new Error("Unable to generate a unique quotation number");
};

module.exports = generateQuotationNumber;
