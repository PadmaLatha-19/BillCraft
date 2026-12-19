const mongoose = require("mongoose");

const RecurringInvoice = require("../models/RecurringInvoice");
const Invoice = require("../models/Invoice");
const Client = require("../models/Client");
const Product = require("../models/Product");
const InvoiceSettings = require("../models/InvoiceSettings");

const generateRecurringInvoiceNumber = require("../utils/recurringInvoiceNumberGenerator");
const generateInvoiceNumber = require("../utils/invoiceNumberGenerator");
const calculateInvoice = require("../utils/invoiceCalculations");
const {
    VALID_FREQUENCIES,
    normalizeToUtcDate,
    getLocalTodayUtc,
    calculateNextInvoiceDate,
    getInitialNextInvoiceDate,
    isDateDue,
    hasDatePassedEndDate,
    deriveDueDateFromTerms
} = require("../utils/recurringInvoiceScheduler");

const RECURRING_STATUSES = ["active", "paused", "completed", "cancelled"];

const ALLOWED_STATUS_TRANSITIONS = {
    active: ["paused", "completed", "cancelled"],
    paused: ["active", "completed", "cancelled"],
    completed: [],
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

const findUserRecurring = async (recurringId, userId, session = null) => {
    if (!mongoose.isValidObjectId(recurringId)) {
        throw createHttpError("Invalid recurring invoice ID", 400);
    }

    const query = RecurringInvoice.findOne({ _id: recurringId, userId });
    if (session) {
        query.session(session);
    }

    const recurring = await query;
    if (!recurring) {
        throw createHttpError("Recurring invoice configuration not found", 404);
    }

    return recurring;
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

// Build validated recurring invoice payload from database records and calculation helpers.
const buildRecurringData = async (body, userId) => {
    const {
        clientId,
        items,
        discount,
        discountType: rawDiscountType,
        discountValue: rawDiscountValue,
        taxType: requestedTaxType,
        frequency,
        startDate,
        endDate,
        maximumInvoices,
        notes,
        paymentTerms
    } = body;

    if (!clientId || !mongoose.isValidObjectId(clientId)) {
        throw createHttpError("A valid client ID is required", 400);
    }

    if (!Array.isArray(items) || items.length === 0) {
        throw createHttpError("Add at least one recurring invoice item", 400);
    }

    if (!frequency || !VALID_FREQUENCIES.includes(frequency)) {
        throw createHttpError(
            `Invalid frequency. Allowed values: ${VALID_FREQUENCIES.join(", ")}`,
            400
        );
    }

    const parsedStartDate = normalizeToUtcDate(startDate);
    if (!parsedStartDate) {
        throw createHttpError("A valid startDate is required", 400);
    }

    let parsedEndDate = null;
    if (endDate !== undefined && endDate !== null && endDate !== "") {
        parsedEndDate = normalizeToUtcDate(endDate);
        if (!parsedEndDate) {
            throw createHttpError("Invalid endDate provided", 400);
        }
        if (parsedEndDate.getTime() < parsedStartDate.getTime()) {
            throw createHttpError("endDate cannot be earlier than startDate", 400);
        }
    }

    let parsedMaxInvoices = null;
    if (
        maximumInvoices !== undefined &&
        maximumInvoices !== null &&
        maximumInvoices !== ""
    ) {
        const numericMax = Number(maximumInvoices);
        if (!Number.isInteger(numericMax) || numericMax < 1) {
            throw createHttpError(
                "maximumInvoices must be a positive whole number",
                400
            );
        }
        parsedMaxInvoices = numericMax;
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
            throw createHttpError(
                "Invalid tax type. Allowed values are GST or IGST",
                400
            );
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
                throw createHttpError(
                    "One of the selected products was not found",
                    404
                );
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

            if (
                rawPrice === undefined ||
                rawPrice === null ||
                rawPrice === "" ||
                !Number.isFinite(price) ||
                price < 0
            ) {
                throw createHttpError(
                    "Item price must be a valid non-negative number",
                    400
                );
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

    const calculations = calculateInvoice(
        calcInputItems,
        { type: discountType, value: discountValue },
        taxType
    );

    const recurringItems = calculations.items.map((calcItem) => ({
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

    const resolvedPaymentTerms =
        paymentTerms !== undefined
            ? String(paymentTerms)
            : settings?.paymentPreferences?.paymentTerms || "";

    return {
        clientId: client._id,
        businessProfile,
        clientDetails,
        items: recurringItems,
        taxType,
        discountType,
        discountValue,
        subtotal: calculations.subtotal,
        totalDiscount: calculations.totalDiscount,
        taxableAmount: calculations.taxableAmount,
        taxSummary: calculations.taxSummary,
        grandTotal: calculations.grandTotal,
        frequency,
        startDate: parsedStartDate,
        endDate: parsedEndDate,
        maximumInvoices: parsedMaxInvoices,
        notes: notes !== undefined ? String(notes) : "",
        paymentTerms: resolvedPaymentTerms
    };
};

// 1. CREATE RECURRING INVOICE
const createRecurringInvoice = async (req, res) => {
    try {
        const recurringData = await buildRecurringData(
            req.body,
            req.user.userId
        );

        const recurringInvoiceNumber = await generateRecurringInvoiceNumber(
            req.user.userId
        );

        const nextInvoiceDate = getInitialNextInvoiceDate(
            recurringData.startDate,
            recurringData.frequency
        );

        const recurringInvoice = await RecurringInvoice.create({
            ...recurringData,
            userId: req.user.userId,
            recurringInvoiceNumber,
            nextInvoiceDate,
            lastGeneratedDate: null,
            totalInvoicesGenerated: 0,
            isActive: true,
            status: "active"
        });

        return res.status(201).json({
            success: true,
            message: "Recurring invoice configuration created successfully",
            recurringInvoice
        });
    } catch (error) {
        console.error("CREATE RECURRING INVOICE ERROR:", error);
        return handleControllerError(
            res,
            error,
            "Unable to create recurring invoice configuration"
        );
    }
};

// 2. GET ALL RECURRING INVOICES
const getRecurringInvoices = async (req, res) => {
    try {
        const query = { userId: req.user.userId };

        if (req.query.status) {
            if (!RECURRING_STATUSES.includes(req.query.status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid recurring invoice status"
                });
            }
            query.status = req.query.status;
        }

        if (req.query.frequency) {
            if (!VALID_FREQUENCIES.includes(req.query.frequency)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid recurring frequency"
                });
            }
            query.frequency = req.query.frequency;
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

        const recurringInvoices = await RecurringInvoice.find(query).sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: recurringInvoices.length,
            recurringInvoices
        });
    } catch (error) {
        return handleControllerError(
            res,
            error,
            "Unable to fetch recurring invoices"
        );
    }
};

// 8. GET UPCOMING RECURRING INVOICES
const getUpcomingRecurringInvoices = async (req, res) => {
    try {
        const todayUtc = getLocalTodayUtc();
        let daysAhead = 30;

        if (req.query.days !== undefined) {
            const parsedDays = Number(req.query.days);
            if (!Number.isFinite(parsedDays) || parsedDays < 0) {
                return res.status(400).json({
                    success: false,
                    message: "days query parameter must be a non-negative number"
                });
            }
            daysAhead = Math.floor(parsedDays);
        }

        const cutoffUtc = new Date(
            Date.UTC(
                todayUtc.getUTCFullYear(),
                todayUtc.getUTCMonth(),
                todayUtc.getUTCDate() + daysAhead
            )
        );

        const upcomingDocs = await RecurringInvoice.find({
            userId: req.user.userId,
            status: "active",
            isActive: true,
            nextInvoiceDate: {
                $ne: null,
                $lte: cutoffUtc
            }
        }).sort({ nextInvoiceDate: 1 });

        const upcoming = upcomingDocs.map((doc) => ({
            ...doc.toObject(),
            isDue: isDateDue(doc.nextInvoiceDate)
        }));

        return res.status(200).json({
            success: true,
            count: upcoming.length,
            windowDays: daysAhead,
            upcoming
        });
    } catch (error) {
        return handleControllerError(
            res,
            error,
            "Unable to fetch upcoming recurring invoices"
        );
    }
};

// 3. GET SINGLE RECURRING INVOICE
const getRecurringInvoiceById = async (req, res) => {
    try {
        const recurringInvoice = await findUserRecurring(
            req.params.id,
            req.user.userId
        );

        return res.status(200).json({
            success: true,
            recurringInvoice
        });
    } catch (error) {
        return handleControllerError(
            res,
            error,
            "Unable to fetch recurring invoice configuration"
        );
    }
};

// 4. UPDATE RECURRING INVOICE
const updateRecurringInvoice = async (req, res) => {
    try {
        const recurring = await findUserRecurring(
            req.params.id,
            req.user.userId
        );

        if (["completed", "cancelled"].includes(recurring.status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot edit a ${recurring.status} recurring invoice configuration`
            });
        }

        const updatedData = await buildRecurringData(
            req.body,
            req.user.userId
        );

        if (recurring.totalInvoicesGenerated > 0) {
            const existingStart = normalizeToUtcDate(recurring.startDate);
            if (
                existingStart &&
                updatedData.startDate.getTime() !== existingStart.getTime()
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Start date cannot be modified after invoices have already been generated"
                });
            }

            if (
                updatedData.maximumInvoices !== null &&
                updatedData.maximumInvoices < recurring.totalInvoicesGenerated
            ) {
                return res.status(400).json({
                    success: false,
                    message: `maximumInvoices cannot be less than invoices already generated (${recurring.totalInvoicesGenerated})`
                });
            }
        }

        const computedNextDate =
            recurring.totalInvoicesGenerated === 0
                ? getInitialNextInvoiceDate(
                      updatedData.startDate,
                      updatedData.frequency
                  )
                : calculateNextInvoiceDate(
                      recurring.startDate,
                      updatedData.frequency,
                      recurring.totalInvoicesGenerated
                  );

        if (
            updatedData.endDate &&
            hasDatePassedEndDate(computedNextDate, updatedData.endDate)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "endDate cannot be earlier than the next scheduled invoice date"
            });
        }

        Object.assign(recurring, updatedData, {
            nextInvoiceDate: computedNextDate
        });

        await recurring.save();

        return res.status(200).json({
            success: true,
            message: "Recurring invoice configuration updated successfully",
            recurringInvoice: recurring
        });
    } catch (error) {
        return handleControllerError(
            res,
            error,
            "Unable to update recurring invoice configuration"
        );
    }
};

// 5. UPDATE RECURRING INVOICE STATUS
const updateRecurringInvoiceStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!status || !RECURRING_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Allowed values: ${RECURRING_STATUSES.join(", ")}`
            });
        }

        const recurring = await findUserRecurring(
            req.params.id,
            req.user.userId
        );

        if (recurring.status === status) {
            return res.status(400).json({
                success: false,
                message: `Recurring configuration is already ${status}`
            });
        }

        const allowedNext = ALLOWED_STATUS_TRANSITIONS[recurring.status] || [];
        if (!allowedNext.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change status from ${recurring.status} to ${status}`
            });
        }

        if (status === "active") {
            if (
                recurring.maximumInvoices !== null &&
                recurring.totalInvoicesGenerated >= recurring.maximumInvoices
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Cannot resume schedule because maximumInvoices has already been reached"
                });
            }

            if (
                recurring.endDate &&
                recurring.nextInvoiceDate &&
                hasDatePassedEndDate(
                    recurring.nextInvoiceDate,
                    recurring.endDate
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Cannot resume schedule because endDate has already passed"
                });
            }
        }

        recurring.status = status;
        recurring.isActive = status === "active";

        if (status === "completed" || status === "cancelled") {
            recurring.nextInvoiceDate = null;
        }

        await recurring.save();

        return res.status(200).json({
            success: true,
            message: `Recurring invoice configuration ${status} successfully`,
            recurringInvoice: recurring
        });
    } catch (error) {
        return handleControllerError(
            res,
            error,
            "Unable to update recurring invoice status"
        );
    }
};

// 6. DELETE RECURRING INVOICE
const deleteRecurringInvoice = async (req, res) => {
    try {
        const recurring = await findUserRecurring(
            req.params.id,
            req.user.userId
        );

        if (recurring.totalInvoicesGenerated > 0) {
            return res.status(400).json({
                success: false,
                message:
                    "Cannot delete a recurring configuration that has already generated invoices. Cancel it instead."
            });
        }

        await recurring.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Recurring invoice configuration deleted successfully"
        });
    } catch (error) {
        return handleControllerError(
            res,
            error,
            "Unable to delete recurring invoice configuration"
        );
    }
};

const computeNextScheduleState = (recurring) => {
    const newTotalGenerated = recurring.totalInvoicesGenerated + 1;
    const candidateNextDate = calculateNextInvoiceDate(
        recurring.startDate,
        recurring.frequency,
        newTotalGenerated
    );

    const reachedMax =
        recurring.maximumInvoices !== null &&
        recurring.maximumInvoices !== undefined &&
        newTotalGenerated >= recurring.maximumInvoices;

    const passedEnd =
        recurring.endDate !== null &&
        recurring.endDate !== undefined &&
        hasDatePassedEndDate(candidateNextDate, recurring.endDate);

    const isCompleted = reachedMax || passedEnd;

    return {
        newTotalGenerated,
        lastGeneratedDate: recurring.nextInvoiceDate,
        nextInvoiceDate: isCompleted ? null : candidateNextDate,
        status: isCompleted ? "completed" : "active",
        isActive: !isCompleted
    };
};

const buildGeneratedInvoicePayload = (recurring, invoiceNumber) => {
    const invoiceDateUtc =
        normalizeToUtcDate(recurring.nextInvoiceDate) || getLocalTodayUtc();
    const dueDateUtc = deriveDueDateFromTerms(
        invoiceDateUtc,
        recurring.paymentTerms
    );

    const invoiceItems = recurring.items.map((item) => ({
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

    return {
        userId: recurring.userId,
        invoiceNumber,
        clientId: recurring.clientId,
        businessProfile: recurring.businessProfile || {},
        clientDetails: recurring.clientDetails || {},
        items: invoiceItems,
        taxType: recurring.taxType || "GST",
        discount: {
            type: recurring.discountType || "fixed",
            value: recurring.discountValue ?? 0
        },
        subtotal: recurring.subtotal,
        totalDiscount: recurring.totalDiscount,
        taxableAmount: recurring.taxableAmount,
        taxSummary: recurring.taxSummary,
        grandTotal: recurring.grandTotal,
        amountPaid: 0,
        balanceDue: recurring.grandTotal,
        invoiceDate: invoiceDateUtc,
        dueDate: dueDateUtc,
        paymentTerms: recurring.paymentTerms || "",
        notes: recurring.notes || "",
        status: "draft"
    };
};

const executeScheduleGeneration = async ({
    recurringId,
    userId,
    referenceDate = new Date(),
    session = null
}) => {
    const recurring = await findUserRecurring(recurringId, userId, session);

    if (recurring.status !== "active" || !recurring.isActive) {
        throw createHttpError(
            `Cannot generate invoice for a ${recurring.status} recurring configuration`,
            400
        );
    }

    if (!recurring.nextInvoiceDate) {
        throw createHttpError(
            "No upcoming invoice date is scheduled for this configuration",
            400
        );
    }

    if (!isDateDue(recurring.nextInvoiceDate, referenceDate)) {
        throw createHttpError(
            "Recurring invoice is not due yet for generation",
            400
        );
    }

    if (
        recurring.endDate &&
        hasDatePassedEndDate(recurring.nextInvoiceDate, recurring.endDate)
    ) {
        throw createHttpError("Recurring schedule endDate has already passed", 400);
    }

    if (
        recurring.maximumInvoices !== null &&
        recurring.maximumInvoices !== undefined &&
        recurring.totalInvoicesGenerated >= recurring.maximumInvoices
    ) {
        throw createHttpError(
            "Maximum invoice generation count has already been reached",
            400
        );
    }

    const previousSnapshot = {
        lastGeneratedDate: recurring.lastGeneratedDate,
        totalInvoicesGenerated: recurring.totalInvoicesGenerated,
        nextInvoiceDate: recurring.nextInvoiceDate,
        status: recurring.status,
        isActive: recurring.isActive
    };

    const nextState = computeNextScheduleState(recurring);

    // Atomically claim this exact scheduled occurrence to prevent duplicate generation.
    const claimedRecurring = await RecurringInvoice.findOneAndUpdate(
        {
            _id: recurring._id,
            userId,
            status: "active",
            isActive: true,
            nextInvoiceDate: previousSnapshot.nextInvoiceDate,
            totalInvoicesGenerated: previousSnapshot.totalInvoicesGenerated
        },
        {
            $set: {
                lastGeneratedDate: nextState.lastGeneratedDate,
                totalInvoicesGenerated: nextState.totalInvoicesGenerated,
                nextInvoiceDate: nextState.nextInvoiceDate,
                status: nextState.status,
                isActive: nextState.isActive
            }
        },
        {
            new: true,
            ...(session ? { session } : {})
        }
    );

    if (!claimedRecurring) {
        throw createHttpError(
            "This scheduled invoice occurrence was already generated or modified",
            409
        );
    }

    try {
        const invoiceNumber = await generateUniqueInvoiceNumber(
            userId,
            session
        );
        const invoicePayload = buildGeneratedInvoicePayload(
            recurring,
            invoiceNumber
        );

        const [createdInvoice] = await Invoice.create(
            [invoicePayload],
            session ? { session } : undefined
        );

        return {
            recurringInvoice: claimedRecurring,
            invoice: createdInvoice
        };
    } catch (invoiceError) {
        // Compensating rollback in non-transactional fallback mode so schedule never advances without an invoice.
        if (!session) {
            await RecurringInvoice.updateOne(
                { _id: recurring._id, userId },
                { $set: previousSnapshot }
            ).catch(() => {});
        }
        throw invoiceError;
    }
};

// Reusable helper callable by both HTTP controller and future server-side cron workers.
const generateDueInvoiceForSchedule = async ({
    recurringId,
    userId,
    referenceDate = new Date()
}) => {
    let session;
    try {
        session = await mongoose.startSession();
        let result;

        try {
            await session.withTransaction(async () => {
                result = await executeScheduleGeneration({
                    recurringId,
                    userId,
                    referenceDate,
                    session
                });
            });
            return result;
        } catch (txError) {
            const isTxUnsupported =
                txError.code === 20 ||
                /Transaction numbers are only allowed on a replica set/i.test(
                    txError.message || ""
                ) ||
                /sessions are not supported/i.test(txError.message || "");

            if (!isTxUnsupported) {
                throw txError;
            }

            return executeScheduleGeneration({
                recurringId,
                userId,
                referenceDate,
                session: null
            });
        }
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// 7. GENERATE INVOICE FROM RECURRING CONFIGURATION
const generateInvoiceFromRecurring = async (req, res) => {
    try {
        const result = await generateDueInvoiceForSchedule({
            recurringId: req.params.id,
            userId: req.user.userId
        });

        return res.status(201).json({
            success: true,
            message: "Invoice generated from recurring configuration successfully",
            recurringInvoice: result.recurringInvoice,
            invoice: result.invoice
        });
    } catch (error) {
        console.error("GENERATE RECURRING INVOICE ERROR:", error);
        return handleControllerError(
            res,
            error,
            "Unable to generate invoice from recurring configuration"
        );
    }
};

module.exports = {
    createRecurringInvoice,
    getRecurringInvoices,
    getRecurringInvoiceById,
    updateRecurringInvoice,
    updateRecurringInvoiceStatus,
    deleteRecurringInvoice,
    generateInvoiceFromRecurring,
    getUpcomingRecurringInvoices,
    generateDueInvoiceForSchedule
};
