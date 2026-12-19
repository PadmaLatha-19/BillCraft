

const mongoose = require("mongoose");
const Product = require("../models/Product");

// Create Product
const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            type,
            price,
            unit,
            hsnSac,
            gstRate
        } = req.body;

        if (!name || price === undefined || price === null || price === "") {
            return res.status(400).json({
                success: false,
                message: "Product name and price are required"
            });
        }

        const product = await Product.create({
            userId: req.user.userId,
            name,
            description,
            type,
            price,
            unit,
            hsnSac,
            gstRate
        });

        res.status(201).json({
            success: true,
            message: "Product created successfully",
            product
        });

    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: "Unable to create product"
        });
    }
};

// Get All Products
const getProducts = async (req, res) => {
    try {
        const products = await Product.find({
            userId: req.user.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch products"
        });
    }
};

// Get Single Product
const getProductById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            product
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch product"
        });
    }
};

// Update Product
const updateProduct = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const allowedFields = [
            "name",
            "description",
            "type",
            "price",
            "unit",
            "hsnSac",
            "gstRate",
            "isActive"
        ];

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        if (updates.name !== undefined && !updates.name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Product name cannot be empty"
            });
        }

        const product = await Product.findOneAndUpdate(
            {
                _id: req.params.id,
                userId: req.user.userId
            },
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product
        });

    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: "Unable to update product"
        });
    }
};

// Delete Product
const deleteProduct = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to delete product"
        });
    }
};

module.exports = {
    createProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct
};
