const tokenModel = require('../models/token');
const jwt = require('jsonwebtoken');

const verifyToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1];

    if (!token) {
        res.status(401).json({ message: "Authorization token missing" });
    }

    try {
        // Check if token exists in DB
        const tokenRecord = await tokenModel.findOne({ token });
        if (!tokenRecord) {
            return res.status(401).json({ message: 'Token is no longer valid' });
        }

        // Verify token
        jwt.verify(token, process.env.JWT_SECRET, async (error, decoded) => {
            if (error) {
                if (error.name === 'TokenExpiredError') {
                    await tokenModel.deleteOne({ token });
                    return res.status(401).json({ message: 'Token expired and removed from DB' });
                }
                return res.status(403).json({ message: 'Invalid token', error: error.message });
            }

            req.userId = decoded.userId;
            next();
        });
    } catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
}

const adminAuth = (req, res, next) => {
    if (!req.userId) {
        return res.status(403).json({ message: 'Unauthorized access' });
    }
    if (req.userId !== process.env.ADMIN_USER_ID) {
        return res.status(403).json({ message: 'Access denied' });
    }
    next();
}
module.exports = {
    verifyToken,
    adminAuth
}