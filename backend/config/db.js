// backend/config/db.js
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // Connect to MongoDB using environment variable or default local URI
    const mongoURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/universal_inventory";

    await mongoose.connect(mongoURI); // ✅ No options needed in Mongoose 7+
    
    console.log("MongoDB connected successfully");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    process.exit(1); // Stop the server if DB fails
  }
};

module.exports = connectDB;
