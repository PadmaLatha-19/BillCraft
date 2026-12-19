const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    createQuotation,
    getQuotations,
    getQuotationById,
    updateQuotation,
    updateQuotationStatus,
    deleteQuotation,
    convertQuotationToInvoice
} = require("../controllers/quotationController");

router.post("/", protect, createQuotation);

router.get("/", protect, getQuotations);

router.get("/:id", protect, getQuotationById);

router.put("/:id", protect, updateQuotation);

router.patch("/:id/status", protect, updateQuotationStatus);

router.post("/:id/convert", protect, convertQuotationToInvoice);

router.delete("/:id", protect, deleteQuotation);

module.exports = router;
