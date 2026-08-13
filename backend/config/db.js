const mongoose = require("mongoose");

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.warn("MongoDB URI missing. Running without database connection.");
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected 🔥");
  } catch (error) {
    console.error("MongoDB Error:", error.message);
  }
};

module.exports = connectDB;
