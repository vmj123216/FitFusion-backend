const mongoose = require('mongoose');
// const uriDB = 'mongodb://localhost:27017/FitFusion';


const ConnectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {})
        console.log('mongodb connected Successfully');

    } catch (error) {
        process.exit(1);
    }
}

module.exports = ConnectDB;