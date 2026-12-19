const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        clientName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            trim: true,
            lowercase: true
        },

        phone: {
            type: String,
            trim: true
        },

        companyName: {
            type: String,
            trim: true
        },

        address: {
            type: String,
            trim: true
        },

        gstin: {
            type: String,
            trim: true,
            uppercase: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Client", clientSchema);