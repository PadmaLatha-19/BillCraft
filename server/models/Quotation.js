const mongoose = require("mongoose");

const quotationItemSchema = new mongoose.Schema(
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

const quotationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        quotationNumber: {
            type: String,
            required: true,
            trim: true
        },

        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true
        },

        // Snapshot of the business details at quotation creation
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
            type: [quotationItemSchema],
            validate: {
                validator: (items) => Array.isArray(items) && items.length > 0,
                message: "A quotation must contain at least one item"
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

        quotationDate: {
            type: Date,
            default: Date.now
        },

        validUntil: {
            type: Date,
            required: true
        },

        notes: {
            type: String,
            default: ""
        },

        termsAndConditions: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "draft",
                "sent",
                "accepted",
                "rejected",
                "expired",
                "cancelled"
            ],
            default: "draft"
        },

        convertedInvoiceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Invoice",
            default: null
        }
    },
    { timestamps: true }
);

// A quotation number must be unique for each user.
quotationSchema.index(
    { userId: 1, quotationNumber: 1 },
    { unique: true }
);

module.exports = mongoose.model("Quotation", quotationSchema);
