const mongoose = require('mongoose');

const UserStatsModel = new mongoose.model('UserStats', new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UserData',
        require: true,
    },
    date: {
        type: Date,
        default: Date.now
    },
    weight: {
        type: Number,    // in kilograms
        min: 10,
        max: 500,
        required: true
    },
    height: {
        type: Number,    // optional, in centimeters
        min: 50,
        max: 300
    },
    goal: {
        type: String,
        default: ''
    },
}))

module.exports = UserStatsModel;