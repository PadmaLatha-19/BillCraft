const InvoiceSettings = require("../models/InvoiceSettings");

// Get invoice settings
const getSettings = async (req, res) => {
    try {
        let settings = await InvoiceSettings.findOne({
            userId: req.user.userId
        });

        if (!settings) {
            settings = await InvoiceSettings.create({
                userId: req.user.userId
            });
        }

        res.status(200).json({
            success: true,
            settings
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch invoice settings"
        });
    }
};

// Update invoice settings
const updateSettings = async (req, res) => {
    try {
        const { businessProfile, taxSettings, paymentPreferences } = req.body;

        const updates = {};

        if (businessProfile !== undefined)
            updates.businessProfile = businessProfile;

        if (taxSettings !== undefined)
            updates.taxSettings = taxSettings;

        if (paymentPreferences !== undefined)
            updates.paymentPreferences = paymentPreferences;

        const settings = await InvoiceSettings.findOneAndUpdate(
            { userId: req.user.userId },
            { $set: updates },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        res.status(200).json({
            success: true,
            message: "Invoice settings updated successfully",
            settings
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update invoice settings"
        });
    }
};

module.exports = { getSettings, updateSettings };