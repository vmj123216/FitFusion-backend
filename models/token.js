const mongoose = require("mongoose");

const tokenSchema = new mongoose.model('token', new mongoose.Schema({
    token: {
        type: String,
        required: true
    }
}))

module.exports = tokenSchema;