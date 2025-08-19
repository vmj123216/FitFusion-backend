const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const UserStatsModel = require('../models/UserStatsModel');
const tokenModel = require('../models/token');
const Joi = require('joi');
const workoutModel = require('../models/workoutModel');


async function updateUser(req, res) {
    const { name, email, contact, goal, height, weight } = req.body;

    const schema = Joi.object({
        name: Joi.string().optional(),
        email: Joi.string().email().optional(),
        contact: Joi.string().length(10).pattern(/^[0-9]+$/).optional(),
        goal: Joi.string().optional(),
        height: Joi.number().optional(),
        weight: Joi.number().optional()
    });

    const { error } = schema.validate({ name, email, contact, goal, height, weight });

    if (error) {
        return res.status(400).json({ message: "Validation Error", error: error.details[0].message });
    }

    try {
        const updatedData = {};
        if (name) updatedData.name = name;
        if (email) updatedData.email = email;
        if (contact) updatedData.contact = contact;
        const userStats = {};
        if (goal) userStats.goal = goal;
        if (height) userStats.height = height;
        if (weight) userStats.weight = weight;

        const user = await userModel.findByIdAndUpdate(req.userId, updatedData, { new: true });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (height || weight || goal) {
            await UserStatsModel.findOneAndUpdate(
                { user: req.userId },
                {
                    $set: {
                        ...(height && { height }),
                        ...(weight && { weight }),
                        ...(goal && { goal })
                    }
                },
                { new: true, upsert: true }
            );
        }
        return res.status(200).json({ message: "User updated successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Failed to update user", error: error.message });
    }
}

async function getAllUser(req, res) {
    try {
        const users = await userModel.find({ role: { $regex: /^user$/i } });
        return res.status(200).json({
            message: "Users fetched successfully",
            users: users
        });

    } catch (error) {
        console.error("Error fetching users:", error);
        return res.status(500).json({
            message: "Error Fetching User Data",
            error: error.message
        });
    }
}

async function GetUserById(req, res) {
    try {
        const { id } = req.params;
        const user = await userModel.findById(id);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({ message: "User Fetched Successfully ", user: user });
    } catch (error) {
        console.error("Error fetching user:", error);
        return res.status(500).json({ message: "Error fetching user", error: error.message });
    }
}



async function EditUserByAdmin(req, res) {
    try {
        const { id } = req.params;
        const { name, email, contact, gender, age, role } = req.body;

        // Validate request body
        const schema = Joi.object({
            name: Joi.string().min(3).max(30).required(),
            email: Joi.string().email().required(),
            contact: Joi.string().length(10).pattern(/^[0-9]+$/).required(),
            gender: Joi.string().valid('Male', 'Female', 'Other').optional(),
            age: Joi.number().min(10).max(100).required(),
            role: Joi.string().valid('User', 'Admin').required()
        });

        const { error } = schema.validate({ name, email, contact, gender, age, role });
        if (error) {
            return res.status(400).json({
                message: "Validation Error",
                error: error.details[0].message
            });
        }

        // Update user and return updated document
        const updatedUser = await userModel.findByIdAndUpdate(
            id,
            { name, email, contact, gender, age, role },
            { new: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({
            message: "User updated successfully",
            user: updatedUser
        });

    } catch (error) {
        console.error("Error updating user:", error);
        return res.status(500).json({
            message: "Error updating user",
            error: error.message
        });
    }
}

async function viewUser(req, res) {
    try {
        const { id } = req.params;
        if (!id) {
            return res.status(401).json({ message: "User ID is required" });
        }

        const user = await userModel.findById(id).select('-password -__v');
        const userStat = await UserStatsModel.find({ user: id });
        const workouts = await workoutModel.find({ user: id });

        if (!workouts) {
            return res.status(404).json({ message: "No workouts found for this user" })
        };
        if (!userStat) {
            return res.status(404).json({ message: "User stats not found" });
        }
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({
            message: "User data fetched successfully",
            user: user,
            userStats: userStat,
            userworkouts: workouts,
        });
    } catch (error) {
        console.error("Error fetching user data:", error);
        return res.status(500).json({ message: "Internal server error", error: error.message });
    }

}

async function DeleteUser(req, res) {
    const { id } = req.params;
    try {
        const user = await userModel.findByIdAndDelete(id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
        console.error("Error deleting user:", error);
        return res.status(500).json({ message: "Error deleting user", error: error.message });
    }
}

module.exports = {
    updateUser,
    getAllUser,
    EditUserByAdmin,
    GetUserById,
    viewUser,
    DeleteUser,
}