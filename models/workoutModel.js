const mongoose = require('mongoose');

const workoutSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UserData',
        required: true,
    },
    workouts: [
        {
            date: {
                type: String,
                required: true
            },
            name: {
                type: String, // e.g., "Push Day"
                required: true
            },
            duration: {
                type: String, // e.g., "45 min"
                default: "30 min"
            },
            calories: {
                type: Number, // e.g., 300
                default: 0
            },
            streak: {
                type: Number, // e.g., 5
                default: 0
            },
            completed: {
                type: {
                    type: String, // workout type name
                    required: true
                },
                exercises: {
                    type: [Number], // completed exercise indexes
                    default: []
                }
            }
        }
    ]
});

module.exports = mongoose.model('Workout', workoutSchema);
