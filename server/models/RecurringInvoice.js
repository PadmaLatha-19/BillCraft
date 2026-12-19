const mongoose = require("mongoose");

const recurringItemSchema = new mongoose.Schema(
    {
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            default: null
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            trim: true,
            default: ""
        },
        quantity: {
            type: Number,
            required: true,
            min: 0.001
        },
        unit: {
            type: String,
            trim: true,
            default: "Piece"
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        hsnSac: {
            type: String,
            trim: true,
            default: ""
        },
        gstRate: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },
        taxableAmount: { type: Number, default: 0 },
        cgst: { type: Number, default: 0 },
        sgst: { type: Number, default: 0 },
        igst: { type: Number, default: 0 },
        taxAmount: { type: Number, default: 0 },
        lineTotal: { type: Number, default: 0 }
    },
    { _id: false }
);

const recurringInvoiceSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        recurringInvoiceNumber: {
            type: String,
            required: true,
            trim: true
        },

        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true
        },

        businessProfile: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        },

        clientDetails: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        },

        items: {
            type: [recurringItemSchema],
            validate: {
                validator: (items) => Array.isArray(items) && items.length > 0,
                message: "A recurring invoice must contain at least one item"
            }
        },

        taxType: {
            type: String,
            enum: ["GST", "IGST"],
            default: "GST"
        },

        discountType: {
            type: String,
            enum: ["fixed", "percentage"],
            default: "fixed"
        },

        discountValue: {
            type: Number,
            default: 0,
            min: 0
        },

        subtotal: { type: Number, default: 0 },
        totalDiscount: { type: Number, default: 0 },
        taxableAmount: { type: Number, default: 0 },

        taxSummary: {
            cgst: { type: Number, default: 0 },
            sgst: { type: Number, default: 0 },
            igst: { type: Number, default: 0 },
            totalTax: { type: Number, default: 0 }
        },

        grandTotal: { type: Number, default: 0 },

        frequency: {
            type: String,
            enum: ["weekly", "monthly", "quarterly", "half-yearly", "yearly"],
            required: true
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            default: null
        },

        nextInvoiceDate: {
            type: Date,
            default: null
        },

        lastGeneratedDate: {
            type: Date,
            default: null
        },

        totalInvoicesGenerated: {
            type: Number,
            default: 0,
            min: 0
        },

        maximumInvoices: {
            type: Number,
            default: null,
            min: 1
        },

        notes: {
            type: String,
            default: ""
        },

        paymentTerms: {
            type: String,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        },

        status: {
            type: String,
            enum: ["active", "paused", "completed", "cancelled"],
            default: "active"
        }
    },
    { timestamps: true }
);

// Each user has unique recurring configuration numbers.
recurringInvoiceSchema.index(
    { userId: 1, recurringInvoiceNumber: 1 },
    { unique: true }
);

// Speeds up user-scoped queries by status and upcoming schedule date.
recurringInvoiceSchema.index({ userId: 1, status: 1, nextInvoiceDate: 1 });

module.exports = mongoose.model("RecurringInvoice", recurringInvoiceSchema);
