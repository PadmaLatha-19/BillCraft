const mongoose = require("mongoose");

const Quotation = require("../models/Quotation");
const Invoice = require("../models/Invoice");
const Client = require("../models/Client");
const Product = require("../models/Product");
const InvoiceSettings = require("../models/InvoiceSettings");

const generateQuotationNumber = require("../utils/quotationNumberGenerator");
const generateInvoiceNumber = require("../utils/invoiceNumberGenerator");
const calculateInvoice = require("../utils/invoiceCalculations");

const QUOTATION_STATUSES = [
    "draft",
    "sent",
    "accepted",
    "rejected",
    "expired",
    "cancelled"
];

const ALLOWED_STATUS_TRANSITIONS = {
    draft: ["sent", "accepted", "rejected", "expired", "cancelled"],
    sent: ["accepted", "rejected", "expired", "cancelled"],
    accepted: ["cancelled"],
    rejected: [],
    expired: [],
    cancelled: []
};

const createHttpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const handleControllerError = (res, error, fallbackMessage) => {
    if (error.statusCode) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message
        });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    return res.status(500).json({
        success: false,
        message: fallbackMessage
    });
};

const findUserQuotation = async (quotationId, userId, session = null) => {
    if (!mongoose.isValidObjectId(quotationId)) {
        throw createHttpError("Invalid quotation ID", 400);
    }

    const query = Quotation.findOne({ _id: quotationId, userId });
    if (session) {
        query.session(session);
    }

    const quotation = await query;
    if (!quotation) {
        throw createHttpError("Quotation not found", 404);
    }

    return quotation;
};

const generateUniqueInvoiceNumber = async (userId, session = null) => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
        const candidate = generateInvoiceNumber();
        const existsQuery = Invoice.exists({ userId, invoiceNumber: candidate });
        if (session) {
            existsQuery.session(session);
        }
        const exists = await existsQuery;
        if (!exists) {
            return candidate;
        }
    }
    throw createHttpError("Unable to generate a unique invoice number", 500);
};

// Build validated quotation payload using trusted database records and invoice calculation logic.
const buildQuotationData = async (body, userId) => {
    const {
        clientId,
        items,
        discount,
        discountType: rawDiscountType,
        discountValue: rawDiscountValue,
        taxType: requestedTaxType,
        quotationDate,
        validUntil,
        notes,
        termsAndConditions
    } = body;

    if (!clientId || !mongoose.isValidObjectId(clientId)) {
        throw createHttpError("A valid client ID is required", 400);
    }

    if (!Array.isArray(items) || items.length === 0) {
        throw createHttpError("Add at least one quotation item", 400);
    }

    const client = await Client.findOne({ _id: clientId, userId });
    if (!client) {
        throw createHttpError("Client not found", 404);
    }

    const settings = await InvoiceSettings.findOne({ userId });

    const businessProfile = settings?.businessProfile?.toObject
        ? settings.businessProfile.toObject()
        : settings?.businessProfile || {};

    const taxEnabled = settings?.taxSettings?.enabled !== false;
    let taxType = settings?.taxSettings?.taxType || "GST";

    if (requestedTaxType !== undefined) {
        if (!["GST", "IGST"].includes(requestedTaxType)) {
            throw createHttpError("Invalid tax type. Allowed values are GST or IGST", 400);
        }
        taxType = requestedTaxType;
    }

    const calcInputItems = [];

    for (const item of items) {
        const quantity = Number(item.quantity);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            throw createHttpError("Item quantity must be greater than zero", 400);
        }

        let name;
        let description = "";
        let unit = "Piece";
        let price;
        let hsnSac = "";
        let gstRate = 0;
        let productId = null;

        if (item.productId) {
            if (!mongoose.isValidObjectId(item.productId)) {
                throw createHttpError("Invalid product ID", 400);
            }

            const product = await Product.findOne({
                _id: item.productId,
                userId
            });

            if (!product) {
                throw createHttpError("One of the selected products was not found", 404);
            }

            productId = product._id;
            name = product.name;
            description = product.description || "";
            unit = product.unit || "Piece";
            price = Number(product.price);
            hsnSac = product.hsnSac || "";
            gstRate = Number(product.gstRate ?? 0);
        } else {
            name = String(item.name ?? item.productName ?? "").trim();
            const rawPrice = item.price ?? item.unitPrice;
            price = Number(rawPrice);
            description = String(item.description || "").trim();
            unit = String(item.unit || "Piece").trim() || "Piece";
            hsnSac = String(item.hsnSac || "").trim();
            gstRate = Number(item.gstRate ?? 0);

            if (!name) {
                throw createHttpError("Each manual item needs a name", 400);
            }

            if (rawPrice === undefined || rawPrice === null || rawPrice === "" || !Number.isFinite(price) || price < 0) {
                throw createHttpError("Item price must be a valid non-negative number", 400);
            }
        }

        if (!taxEnabled) {
            gstRate = 0;
        }

        if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
            throw createHttpError("GST rate must be between 0 and 100", 400);
        }

        calcInputItems.push({
            productId,
            productName: name,
            description,
            quantity,
            unit,
            unitPrice: price,
            hsnSac,
            gstRate
        });
    }

    const discountType = rawDiscountType ?? discount?.type ?? "fixed";
    const discountValue = Number(rawDiscountValue ?? discount?.value ?? 0);

    if (
        !["fixed", "percentage"].includes(discountType) ||
        !Number.isFinite(discountValue) ||
        discountValue < 0 ||
        (discountType === "percentage" && discountValue > 100)
    ) {
        throw createHttpError("Invalid discount details", 400);
    }

    const parsedQuotationDate = quotationDate ? new Date(quotationDate) : new Date();
    const parsedValidUntil = validUntil ? new Date(validUntil) : null;

    if (
        Number.isNaN(parsedQuotationDate.getTime()) ||
        !parsedValidUntil ||
        Number.isNaN(parsedValidUntil.getTime())
    ) {
        throw createHttpError("Valid quotation date and validUntil date are required", 400);
    }

    const calculations = calculateInvoice(
        calcInputItems,
        { type: discountType, value: discountValue },
        taxType
    );

    const quotationItems = calculations.items.map((calcItem) => ({
        productId: calcItem.productId,
        name: calcItem.productName,
        description: calcItem.description,
        quantity: calcItem.quantity,
        unit: calcItem.unit,
        price: calcItem.unitPrice,
        hsnSac: calcItem.hsnSac,
        gstRate: calcItem.gstRate,
        taxableAmount: calcItem.taxableAmount,
        cgst: calcItem.cgst,
        sgst: calcItem.sgst,
        igst: calcItem.igst,
        taxAmount: calcItem.taxAmount,
        lineTotal: calcItem.lineTotal
    }));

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
        items: quotationItems,
        taxType,
        discountType,
        discountValue,
        subtotal: calculations.subtotal,
        totalDiscount: calculations.totalDiscount,
        taxableAmount: calculations.taxableAmount,
        taxSummary: calculations.taxSummary,
        grandTotal: calculations.grandTotal,
        quotationDate: parsedQuotationDate,
        validUntil: parsedValidUntil,
        notes: notes !== undefined ? String(notes) : "",
        termsAndConditions:
            termsAndConditions !== undefined ? String(termsAndConditions) : ""
    };
};

// CREATE QUOTATION
const createQuotation = async (req, res) => {
    try {
        const quotationData = await buildQuotationData(req.body, req.user.userId);
        const quotationNumber = await generateQuotationNumber(req.user.userId);

        const quotation = await Quotation.create({
            ...quotationData,
            userId: req.user.userId,
            quotationNumber,
            status: "draft"
        });

        return res.status(201).json({
            success: true,
            message: "Quotation created successfully",
            quotation
        });
    } catch (error) {
        console.error("CREATE QUOTATION ERROR:", error);
        return handleControllerError(res, error, "Unable to create quotation");
    }
};

// GET ALL QUOTATIONS
const getQuotations = async (req, res) => {
    try {
        const query = { userId: req.user.userId };

        if (req.query.status) {
            if (!QUOTATION_STATUSES.includes(req.query.status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid quotation status"
                });
            }
            query.status = req.query.status;
        }

        if (req.query.clientId) {
            if (!mongoose.isValidObjectId(req.query.clientId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid client ID"
                });
            }
            query.clientId = req.query.clientId;
        }

        const quotations = await Quotation.find(query)
            .populate("convertedInvoiceId", "invoiceNumber status grandTotal")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: quotations.length,
            quotations
        });
    } catch (error) {
        return handleControllerError(res, error, "Unable to fetch quotations");
    }
};

// GET SINGLE QUOTATION
const getQuotationById = async (req, res) => {
    try {
        const quotation = await findUserQuotation(req.params.id, req.user.userId);
        await quotation.populate("convertedInvoiceId", "invoiceNumber status grandTotal");

        return res.status(200).json({
            success: true,
            quotation
        });
    } catch (error) {
        return handleControllerError(res, error, "Unable to fetch quotation");
    }
};

// UPDATE QUOTATION
const updateQuotation = async (req, res) => {
    try {
        const quotation = await findUserQuotation(req.params.id, req.user.userId);

        if (quotation.convertedInvoiceId) {
            return res.status(400).json({
                success: false,
                message: "Converted quotations cannot be edited"
            });
        }

        if (!["draft", "sent"].includes(quotation.status)) {
            return res.status(400).json({
                success: false,
                message: "Only draft or sent quotations can be edited"
            });
        }

        const quotationData = await buildQuotationData(req.body, req.user.userId);
        Object.assign(quotation, quotationData);

        await quotation.save();

        return res.status(200).json({
            success: true,
            message: "Quotation updated successfully",
            quotation
        });
    } catch (error) {
        return handleControllerError(res, error, "Unable to update quotation");
    }
};

// UPDATE QUOTATION STATUS
const updateQuotationStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!status || !QUOTATION_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Allowed values: ${QUOTATION_STATUSES.join(", ")}`
            });
        }

        const quotation = await findUserQuotation(req.params.id, req.user.userId);

        if (quotation.convertedInvoiceId) {
            return res.status(400).json({
                success: false,
                message: "Status cannot be changed after the quotation is converted to an invoice"
            });
        }

        if (quotation.status === status) {
            return res.status(400).json({
                success: false,
                message: `Quotation is already in ${status} status`
            });
        }

        const allowedNext = ALLOWED_STATUS_TRANSITIONS[quotation.status] || [];
        if (!allowedNext.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change quotation status from ${quotation.status} to ${status}`
            });
        }

        quotation.status = status;
        await quotation.save();

        return res.status(200).json({
            success: true,
            message: "Quotation status updated successfully",
            quotation
        });
    } catch (error) {
        return handleControllerError(res, error, "Unable to update quotation status");
    }
};

// DELETE DRAFT QUOTATION
const deleteQuotation = async (req, res) => {
    try {
        const quotation = await findUserQuotation(req.params.id, req.user.userId);

        if (quotation.convertedInvoiceId) {
            return res.status(400).json({
                success: false,
                message: "Converted quotations cannot be deleted"
            });
        }

        if (quotation.status !== "draft") {
            return res.status(400).json({
                success: false,
                message: "Only draft quotations can be deleted"
            });
        }

        await quotation.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Quotation deleted successfully"
        });
    } catch (error) {
        return handleControllerError(res, error, "Unable to delete quotation");
    }
};

// Helper to execute quotation-to-invoice conversion with optional Mongoose session
const executeConversion = async ({ quotationId, userId, dueDateInput, session = null }) => {
    const quotation = await findUserQuotation(quotationId, userId, session);

    if (quotation.convertedInvoiceId) {
        throw createHttpError("This quotation has already been converted to an invoice", 400);
    }

    if (quotation.status !== "accepted") {
        throw createHttpError("Only accepted quotations can be converted into an invoice", 400);
    }

    const settingsQuery = InvoiceSettings.findOne({ userId });
    if (session) {
        settingsQuery.session(session);
    }
    const settings = await settingsQuery;

    const invoiceDate = new Date();
    const dueDate = dueDateInput
        ? new Date(dueDateInput)
        : new Date(invoiceDate.getTime() + 15 * 24 * 60 * 60 * 1000);

    if (Number.isNaN(dueDate.getTime())) {
        throw createHttpError("Invalid due date provided", 400);
    }

    const invoiceNumber = await generateUniqueInvoiceNumber(userId, session);

    const invoiceItems = quotation.items.map((item) => ({
        productId: item.productId || null,
        productName: item.name,
        description: item.description || "",
        quantity: item.quantity,
        unit: item.unit || "Piece",
        unitPrice: item.price,
        hsnSac: item.hsnSac || "",
        gstRate: item.gstRate ?? 0,
        taxableAmount: item.taxableAmount ?? 0,
        cgst: item.cgst ?? 0,
        sgst: item.sgst ?? 0,
        igst: item.igst ?? 0,
        taxAmount: item.taxAmount ?? 0,
        lineTotal: item.lineTotal ?? 0
    }));

    const invoicePayload = {
        userId,
        invoiceNumber,
        clientId: quotation.clientId,
        businessProfile: quotation.businessProfile || {},
        clientDetails: quotation.clientDetails || {},
        items: invoiceItems,
        taxType: quotation.taxType || "GST",
        discount: {
            type: quotation.discountType || "fixed",
            value: quotation.discountValue ?? 0
        },
        subtotal: quotation.subtotal,
        totalDiscount: quotation.totalDiscount,
        taxableAmount: quotation.taxableAmount,
        taxSummary: quotation.taxSummary,
        grandTotal: quotation.grandTotal,
        amountPaid: 0,
        balanceDue: quotation.grandTotal,
        invoiceDate,
        dueDate,
        paymentTerms: settings?.paymentPreferences?.paymentTerms || "",
        notes: quotation.notes || "",
        status: "draft"
    };

    const [createdInvoice] = await Invoice.create(
        [invoicePayload],
        session ? { session } : undefined
    );

    try {
        const updatedQuotation = await Quotation.findOneAndUpdate(
            {
                _id: quotation._id,
                userId,
                status: "accepted",
                convertedInvoiceId: null
            },
            {
                $set: { convertedInvoiceId: createdInvoice._id }
            },
            {
                new: true,
                ...(session ? { session } : {})
            }
        );

        if (!updatedQuotation) {
            throw createHttpError("Quotation could not be linked or was already converted", 409);
        }

        return { quotation: updatedQuotation, invoice: createdInvoice };
    } catch (linkError) {
        if (!session && createdInvoice?._id) {
            await Invoice.deleteOne({ _id: createdInvoice._id }).catch(() => {});
        }
        throw linkError;
    }
};

// CONVERT ACCEPTED QUOTATION TO DRAFT INVOICE
const convertQuotationToInvoice = async (req, res) => {
    const userId = req.user.userId;
    const quotationId = req.params.id;
    const dueDateInput = req.body?.dueDate;

    let session;
    try {
        session = await mongoose.startSession();
        let conversionResult;

        try {
            await session.withTransaction(async () => {
                conversionResult = await executeConversion({
                    quotationId,
                    userId,
                    dueDateInput,
                    session
                });
            });
        } catch (txError) {
            const isStandaloneUnsupported =
                txError.code === 20 ||
                /Transaction numbers are only allowed on a replica set/i.test(txError.message || "");

            if (!isStandaloneUnsupported) {
                throw txError;
            }

            // Fallback for standalone MongoDB instances without replica-set transactions
            conversionResult = await executeConversion({
                quotationId,
                userId,
                dueDateInput,
                session: null
            });
        }

        return res.status(201).json({
            success: true,
            message: "Quotation converted to invoice successfully",
            quotation: conversionResult.quotation,
            invoice: conversionResult.invoice
        });
    } catch (error) {
        console.error("CONVERT QUOTATION ERROR:", error);
        return handleControllerError(res, error, "Unable to convert quotation to invoice");
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

module.exports = {
    createQuotation,
    getQuotations,
    getQuotationById,
    updateQuotation,
    updateQuotationStatus,
    deleteQuotation,
    convertQuotationToInvoice
};
