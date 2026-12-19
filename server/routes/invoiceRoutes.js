

const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    createInvoice,
    getInvoices,
    getInvoiceById,
    updateInvoice,
    updateInvoiceStatus,
    deleteInvoice
} = require("../controllers/invoiceController");

router.post("/", protect, createInvoice);

router.get("/", protect, getInvoices);

router.get("/:id", protect, getInvoiceById);

router.put("/:id", protect, updateInvoice);

router.patch("/:id/status", protect, updateInvoiceStatus);

router.delete("/:id", protect, deleteInvoice);

module.exports = router;
