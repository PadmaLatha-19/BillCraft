
const mongoose = require("mongoose");

const invoiceSettingsSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        businessProfile: {
            businessName: String,
            email: String,
            phone: String,
            address: String,
            gstin: String,
            logo: String
        },

        taxSettings: {
            enabled: {
                type: Boolean,
                default: true
            },
            defaultRate: {
                type: Number,
                default: 18
            },
            taxType: {
                type: String,
                enum: ["GST", "IGST"],
                default: "GST"
            }
        },

        paymentPreferences: {
            upiId: String,
            bankName: String,
            accountNumber: String,
            ifscCode: String,
            paymentTerms: String
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model(
    "InvoiceSettings",
    invoiceSettingsSchema
);
