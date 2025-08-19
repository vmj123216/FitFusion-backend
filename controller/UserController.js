const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const UserStatsModel = require('../models/UserStatsModel');
const tokenModel = require('../models/token');
const Joi = require('joi');
const workoutModel = require('../models/workoutModel');

function generateToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

async function RegisterUser(req, res) {
    const data = req.body;

    const schema = Joi.object({
        name: Joi.string().min(3).max(30).required().messages({
            'string.empty': 'Name is required',
            'string.min': 'Name should have at least 3 characters'
        }),
        age: Joi.number().min(18).max(70).required(),
        gender: Joi.string().valid('Male', 'Female', 'Other').required(),
        contact: Joi.string().length(10).pattern(/^[0-9]+$/).required(),
        email: Joi.string().email({ minDomainSegments: 2, tlds: { allow: ["com", "in"] } }).required().messages({
            'string.email': 'Invalid email format',
            'string.empty': 'Email is required'
        }),
        password: Joi.string().messages({
            'string.pattern.base': 'Password must be 6–20 characters and may include letters and numbers',
            'string.empty': 'Password is required',
        }).pattern(/^[a-zA-Z0-9!@$%^&*()_+=-]{6,20}$/).required(),
    });

    const { error } = schema.validate(data);
    if (error) {
        return res.status(400).json({ message: "Validation Error", error: error.details[0].message });
    }

    try {
        // Save new user
        const user = await userModel.create(data);

        // Generate JWT token
        const token = generateToken(user._id);

        return res.status(201).json({
            message: "User registered successfully",
            token,
        });

    } catch (error) {
        if (error.code === 11000 && error.keyPattern?.email) {
            return res.status(409).json({ message: "Email already exists" });
        } else {
            return res.status(500).json({ message: "Registration failed", error: error.message });
        }
    }
}


async function LoginUser(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email or password is missing' });
    }

    const user = await userModel.findOne({ email, password });
    if (!user) {
        return res.status(401).json({ message: 'Email or password is wrong' });
    }

    const token = generateToken(user._id);
    await tokenModel.create({
        token: token,
    });

    const UserStats = await UserStatsModel.find({ user: user._id }).sort({ date: -1 }).populate('user', 'role');
    if (!UserStats) {
        return res.status(404).json({ message: "No user stats found" });
    }

    return res.json({ message: "Login Successful", token: token, UserStats });
}

async function UserData(req, res) {
    try {
        const user = await userModel.findById(req.userId);
        if (!user) {
            return res.status(404).json({ message: "User Not Found" });
        }

        const userStats = await UserStatsModel.find({ user: req.userId }).sort({ date: -1 });
        const userWorkouts = await workoutModel.findOne({ user: req.userId }).select('workouts').lean();

        return res.status(200).json({
            message: "User Data fetched successfully",
            User: user,
            stats: userStats || [],
            workouts: userWorkouts?.workouts || []
        });
    } catch (error) {
        return res.status(500).json({ message: "Failed to fetch user data", error: error.message });
    }
}

async function validateUserStat(req, res) {

    let { weight, height, goal } = req.body;

    const schema = Joi.object({
        date: Joi.date().default(() => new Date()),
        weight: Joi.number()
            .min(10)
            .max(500)
            .required()
            .messages({
                'number.base': 'Weight must be a number',
                'number.min': 'Weight must be at least 10 kg',
                'number.max': 'Weight must be realistic (below 500 kg)',
                'any.required': 'Weight is required'
            }),
        height: Joi.number()
            .min(50)
            .max(300)
            .messages({
                'number.base': 'Height must be a number',
                'number.min': 'Height must be at least 50 cm',
                'number.max': 'Height must be realistic (below 300 cm)'
            }),
        goal: Joi.string().required()
    });

    const { error, value } = schema.validate({ weight, height, goal });

    if (error) {
        return res.status(400).json({ message: "Validation Error", error: error.details[0].message });
    }

    try {
        await UserStatsModel.create({
            user: req.userId,
            date: value.date,
            weight: value.weight,
            height: value.height,
            goal: value.goal
        });

        return res.status(201).json({ message: "Measurement recorded successfully" });
    } catch (err) {
        return res.status(500).json({ message: "Failed to record measurement", error: err.message });
    }
}


async function UserWorkout(req, res) {
    try {
        const { date, name, duration, calories, streak, completed } = req.body;

        if (!date || !completed || !completed.type) {
            return res.status(400).json({ message: "Date, name, and completed workout details are required" });
        }

        const updatedWorkout = await workoutModel.findOneAndUpdate(
            {
                user: req.userId,
                "workouts.date": date
            },
            {
                $set: {
                    "workouts.$.name": name || completed.type,
                    "workouts.$.duration": duration || "30 min",
                    "workouts.$.calories": calories || 0,
                    "workouts.$.streak": streak || 0,
                    "workouts.$.completed": {
                        type: completed.type,
                        exercises: completed.exercises || []
                    }
                }
            },
            { new: true }
        );

        if (!updatedWorkout) {
            // ✅ If no workout for this date, push a new one
            const newWorkout = await workoutModel.findOneAndUpdate(
                { user: req.userId },
                {
                    $push: {
                        workouts: {
                            date,
                            name: name || completed.type,
                            duration: duration || "30 min",
                            calories: calories || 0,
                            streak: streak || 0,
                            completed: {
                                type: completed.type,
                                exercises: completed.exercises || []
                            }
                        }
                    }
                },
                { upsert: true, new: true }
            );

            return res.status(201).json({ message: "Workout Saved", workout: newWorkout });
        }

        return res.status(200).json({ message: "Workout updated", workout: updatedWorkout });

    } catch (error) {
        res.status(500).json({ message: "Failed to save workout", error: error.message });
    }
}

async function logoutToken(req, res) {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ message: 'Authorization token missing' });
        }
        const tokenRecord = await tokenModel.findOne({ token });
        if (!tokenRecord) return res.status(401).json({ message: "Already Expired token" });

        jwt.verify(token, process.env.JWT_SECRET, async (error) => {   //made changes
            if (tokenRecord) {
                await tokenModel.deleteOne({ token });
                return res.json({ message: 'User Logout Successfully' });
            } else if (error) {
                return res.status(401).json({ message: 'Invalid token', error });
            }
        });
    } catch (error) {
        return res.status(500).json({ message: "Error Deleting Token", error: error.message });
    }
}

module.exports = {
    RegisterUser,
    LoginUser,
    validateUserStat,
    UserData,
    UserWorkout,
    logoutToken
}