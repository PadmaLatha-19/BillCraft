
const Client = require("../models/Client");

// 1. Create a new client
const createClient = async (req, res) => {
    try {
        const {
            clientName,
            email,
            phone,
            companyName,
            address,
            gstin
        } = req.body;

        if (!clientName) {
            return res.status(400).json({
                success: false,
                message: "Client name is required"
            });
        }

        const client = await Client.create({
            userId: req.user.userId,
            clientName,
            email,
            phone,
            companyName,
            address,
            gstin
        });

        res.status(201).json({
            success: true,
            message: "Client created successfully",
            client
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to create client"
        });
    }
};


// 2. Get all clients
const getClients = async (req, res) => {
    try {
        const clients = await Client.find({
            userId: req.user.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: clients.length,
            clients
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch clients"
        });
    }
};


// 3. Get a single client
const getClientById = async (req, res) => {
    try {
        const client = await Client.findOne({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found"
            });
        }

        res.status(200).json({
            success: true,
            client
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch client"
        });
    }
};


// 4. Update client details
const updateClient = async (req, res) => {
    try {
        const allowedFields = [
            "clientName",
            "email",
            "phone",
            "companyName",
            "address",
            "gstin"
        ];

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (
            updates.clientName !== undefined &&
            !updates.clientName.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Client name cannot be empty"
            });
        }

        const client = await Client.findOneAndUpdate(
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

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Client updated successfully",
            client
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update client"
        });
    }
};


// 5. Delete a client
const deleteClient = async (req, res) => {
    try {
        const client = await Client.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.userId
        });

        if (!client) {
            return res.status(404).json({
                success: false,
                message: "Client not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Client deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to delete client"
        });
    }
};


module.exports = {
    createClient,
    getClients,
    getClientById,
    updateClient,
    deleteClient
};
