

const mongoose = require("mongoose");

const invoiceItemSchema = new mongoose.Schema(
    {
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            default: null
        },
        productName: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        quantity: {
            type: Number,
            required: true,
            min: 0.001
        },
        unit: {
            type: String,
            default: "Piece"
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },
        hsnSac: {
            type: String,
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

const invoiceSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        invoiceNumber: {
            type: String,
            required: true
        },

        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true
        },

        // Snapshot of the business details at invoice creation
        businessProfile: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        },

        // Snapshot of the client details
        clientDetails: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        },

        items: {
            type: [invoiceItemSchema],
            validate: {
                validator: items => items.length > 0,
                message: "An invoice must contain at least one item"
            }
        },

        taxType: {
            type: String,
            enum: ["GST", "IGST"],
            default: "GST"
        },

        discount: {
            type: {
                type: String,
                enum: ["percentage", "fixed"],
                default: "fixed"
            },
            value: {
                type: Number,
                default: 0,
                min: 0
            }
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
        amountPaid: { type: Number, default: 0 },
        balanceDue: { type: Number, default: 0 },

        invoiceDate: {
            type: Date,
            default: Date.now
        },

        dueDate: {
            type: Date,
            required: true
        },

        paymentTerms: {
            type: String,
            default: ""
        },

        notes: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "draft",
                "sent",
                "paid",
                "partially_paid",
                "overdue",
                "cancelled"
            ],
            default: "draft"
        }
    },
    { timestamps: true }
);

// An invoice number must be unique for each user.
invoiceSchema.index(
    { userId: 1, invoiceNumber: 1 },
    { unique: true }
);

module.exports = mongoose.model("Invoice", invoiceSchema);
