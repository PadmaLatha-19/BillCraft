const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    createRecurringInvoice,
    getRecurringInvoices,
    getUpcomingRecurringInvoices,
    getRecurringInvoiceById,
    updateRecurringInvoice,
    updateRecurringInvoiceStatus,
    generateInvoiceFromRecurring,
    deleteRecurringInvoice
} = require("../controllers/recurringInvoiceController");

router.post("/", protect, createRecurringInvoice);

router.get("/", protect, getRecurringInvoices);

// Register static /upcoming route before /:id to avoid param conflicts.
router.get("/upcoming", protect, getUpcomingRecurringInvoices);

router.get("/:id", protect, getRecurringInvoiceById);

router.put("/:id", protect, updateRecurringInvoice);

router.patch("/:id/status", protect, updateRecurringInvoiceStatus);

router.post("/:id/generate", protect, generateInvoiceFromRecurring);

router.delete("/:id", protect, deleteRecurringInvoice);

module.exports = router;
