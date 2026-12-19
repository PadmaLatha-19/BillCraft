
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    createClient,
    getClients,
    getClientById,
    updateClient,
    deleteClient
} = require("../controllers/clientController");

router.post("/", protect, createClient);

router.get("/", protect, getClients);

router.get("/:id", protect, getClientById);

router.put("/:id", protect, updateClient);

router.delete("/:id", protect, deleteClient);

module.exports = router;
