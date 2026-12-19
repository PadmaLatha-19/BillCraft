

const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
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

        type: {
            type: String,
            enum: ["product", "service"],
            required: true,
            default: "product"
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        unit: {
            type: String,
            trim: true,
            default: "Piece"
        },

        hsnSac: {
            type: String,
            trim: true,
            default: ""
        },

        gstRate: {
            type: Number,
            default: 18,
            min: 0,
            max: 100
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
