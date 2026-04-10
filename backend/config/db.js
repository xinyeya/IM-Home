const mongoose = require('mongoose');

mongoose.set('bufferCommands', false);

let dbReady = false;

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/imHome';
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
        dbReady = true;
        console.log('MongoDB connected successfully');
        return true;
    } catch (err) {
        dbReady = false;
        console.error('MongoDB connection error:', err.message);
        return false;
    }
};

const isDbReady = () => dbReady && mongoose.connection.readyState === 1;

module.exports = { connectDB, isDbReady };
