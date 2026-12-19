const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    getSettings,
    updateSettings
} = require("../controllers/settingsController");

// Get invoice settings
router.get("/", protect, getSettings);

// Update invoice settings
router.put("/", protect, updateSettings);

module.exports = router;