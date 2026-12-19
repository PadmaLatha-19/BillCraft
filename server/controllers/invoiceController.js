

const mongoose = require("mongoose");

const Invoice = require("../models/Invoice");
const Client = require("../models/Client");
const Product = require("../models/Product");
const InvoiceSettings = require("../models/InvoiceSettings");

const generateInvoiceNumber = require("../utils/invoiceNumberGenerator");
const calculateInvoice = require("../utils/invoiceCalculations");

// Build invoice data using trusted database records.
const buildInvoiceData = async (body, userId) => {
    const {
        clientId,
        items,
        discount = { type: "fixed", value: 0 },
        invoiceDate,
        dueDate,
        notes
    } = body;

    if (!clientId || !mongoose.isValidObjectId(clientId)) {
        const error = new Error("A valid client ID is required");
        error.statusCode = 400;
        throw error;
    }

    if (!Array.isArray(items) || items.length === 0) {
        const error = new Error("Add at least one invoice item");
        error.statusCode = 400;
        throw error;
    }

    const client = await Client.findOne({
        _id: clientId,
        userId
    });

    if (!client) {
        const error = new Error("Client not found");
        error.statusCode = 404;
        throw error;
    }

    const settings = await InvoiceSettings.findOne({ userId });

    const businessProfile = settings?.businessProfile?.toObject
        ? settings.businessProfile.toObject()
        : settings?.businessProfile || {};

    const taxEnabled = settings?.taxSettings?.enabled !== false;
    const taxType = settings?.taxSettings?.taxType || "GST";

    const calculatedInputItems = [];

    for (const item of items) {
        const quantity = Number(item.quantity);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            const error = new Error("Item quantity must be greater than zero");
            error.statusCode = 400;
            throw error;
        }

        let productName;
        let description = "";
        let unit = "Piece";
        let unitPrice;
        let hsnSac = "";
        let gstRate = 0;
        let productId = null;

        if (item.productId) {
            if (!mongoose.isValidObjectId(item.productId)) {
                const error = new Error("Invalid product ID");
                error.statusCode = 400;
                throw error;
            }

            const product = await Product.findOne({
                _id: item.productId,
                userId
            });

            if (!product) {
                const error = new Error("One of the selected products was not found");
                error.statusCode = 404;
                throw error;
            }

            productId = product._id;
            productName = product.name;
            description = product.description || "";
            unit = product.unit || "Piece";
            unitPrice = product.price;
            hsnSac = product.hsnSac || "";
            gstRate = product.gstRate ?? 0;

        } else {
            productName = String(item.productName || "").trim();
            unitPrice = Number(item.unitPrice);
            description = item.description || "";
            unit = item.unit || "Piece";
            hsnSac = item.hsnSac || "";
            gstRate = Number(item.gstRate ?? 0);

            if (!productName) {
                const error = new Error("Each manual item needs a name");
                error.statusCode = 400;
                throw error;
            }

            if (!Number.isFinite(unitPrice) || unitPrice < 0) {
                const error = new Error("Item price must be a valid non-negative number");
                error.statusCode = 400;
                throw error;
            }
        }

        if (!taxEnabled) {
            gstRate = 0;
        }

        if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
            const error = new Error("GST rate must be between 0 and 100");
            error.statusCode = 400;
            throw error;
        }

        calculatedInputItems.push({
            productId,
            productName,
            description,
            quantity,
            unit,
            unitPrice,
            hsnSac,
            gstRate
        });
    }

    const discountType = discount.type || "fixed";
    const discountValue = Number(discount.value ?? 0);

    if (
        !["fixed", "percentage"].includes(discountType) ||
        !Number.isFinite(discountValue) ||
        discountValue < 0 ||
        (discountType === "percentage" && discountValue > 100)
    ) {
        const error = new Error("Invalid discount details");
        error.statusCode = 400;
        throw error;
    }

    const parsedInvoiceDate = invoiceDate
        ? new Date(invoiceDate)
        : new Date();

    const parsedDueDate = dueDate
        ? new Date(dueDate)
        : null;

    if (
        Number.isNaN(parsedInvoiceDate.getTime()) ||
        !parsedDueDate ||
        Number.isNaN(parsedDueDate.getTime())
    ) {
        const error = new Error("Valid invoice date and due date are required");
        error.statusCode = 400;
        throw error;
    }

    const calculations = calculateInvoice(
        calculatedInputItems,
        { type: discountType, value: discountValue },
        taxType
    );

    const clientDetails = {
        clientName: client.clientName,
        email: client.email,
        phone: client.phone,
        companyName: client.companyName,
        address: client.address,
        gstin: client.gstin
    };

    return {
        clientId: client._id,
        businessProfile,
        clientDetails,
        items: calculations.items,
        taxType,
        discount: {
            type: discountType,
            value: discountValue
        },
        subtotal: calculations.subtotal,
        totalDiscount: calculations.totalDiscount,
        taxableAmount: calculations.taxableAmount,
        taxSummary: calculations.taxSummary,
        grandTotal: calculations.grandTotal,
        amountPaid: 0,
        balanceDue: calculations.grandTotal,
        invoiceDate: parsedInvoiceDate,
        dueDate: parsedDueDate,
        paymentTerms: settings?.paymentPreferences?.paymentTerms || "",
        notes: notes || ""
    };
};

// CREATE INVOICE
const createInvoice = async (req, res) => {
    try {
        const invoiceData = await buildInvoiceData(
            req.body,
            req.user.userId
        );

        const invoice = await Invoice.create({
            ...invoiceData,
            userId: req.user.userId,
            invoiceNumber: generateInvoiceNumber()
        });

        res.status(201).json({
            success: true,
            message: "Invoice created successfully",
            invoice
        });

    } catch (error) {
        console.error("CREATE INVOICE ERROR:", error);

        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message,
            errorName: error.name
        });
    }
};

// GET ALL INVOICES
const getInvoices = async (req, res) => {
    try {
        const query = {
            userId: req.user.userId
        };

        if (req.query.status) {
            const allowedStatuses = [
                "draft",
                "sent",
                "paid",
                "partially_paid",
                "overdue",
                "cancelled"
            ];

            if (!allowedStatuses.includes(req.query.status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid invoice status"
                });
            }

            query.status = req.query.status;
        }

        const invoices = await Invoice.find(query)
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: invoices.length,
            invoices
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch invoices"
        });
    }
};

// GET SINGLE INVOICE
const getInvoiceById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid invoice ID"
            });
        }

        const invoice = await Invoice.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found"
            });
        }

        res.status(200).json({
            success: true,
            invoice
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch invoice"
        });
    }
};

// UPDATE DRAFT INVOICE
const updateInvoice = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid invoice ID"
            });
        }

        const invoice = await Invoice.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found"
            });
        }

        if (invoice.status !== "draft") {
            return res.status(400).json({
                success: false,
                message: "Only draft invoices can be edited"
            });
        }

        const invoiceData = await buildInvoiceData(
            req.body,
            req.user.userId
        );

        Object.assign(invoice, invoiceData);

        await invoice.save();

        res.status(200).json({
            success: true,
            message: "Invoice updated successfully",
            invoice
        });

    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to update invoice"
        });
    }
};

// UPDATE INVOICE STATUS
const updateInvoiceStatus = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid invoice ID"
            });
        }

        const { status } = req.body;

        if (!["sent", "cancelled"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Allowed status changes are sent or cancelled"
            });
        }

        const invoice = await Invoice.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found"
            });
        }

        if (
            invoice.status !== "draft" &&
            !(invoice.status === "sent" && status === "cancelled")
        ) {
            return res.status(400).json({
                success: false,
                message: "This invoice status cannot be changed"
            });
        }

        invoice.status = status;
        await invoice.save();

        res.status(200).json({
            success: true,
            message: "Invoice status updated successfully",
            invoice
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update invoice status"
        });
    }
};

// DELETE DRAFT INVOICE
const deleteInvoice = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid invoice ID"
            });
        }

        const invoice = await Invoice.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found"
            });
        }

        if (invoice.status !== "draft") {
            return res.status(400).json({
                success: false,
                message: "Only draft invoices can be deleted"
            });
        }

        await invoice.deleteOne();

        res.status(200).json({
            success: true,
            message: "Invoice deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to delete invoice"
        });
    }
};

module.exports = {
    createInvoice,
    getInvoices,
    getInvoiceById,
    updateInvoice,
    updateInvoiceStatus,
    deleteInvoice
};
