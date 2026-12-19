
const express = require("express");
const router = express.Router();

const { registerUser, loginUser } = require("../controllers/authController");
// User Login
router.post("/login", loginUser);
// User Registration
router.post("/register", registerUser);

module.exports = router;
