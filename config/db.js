const mongoose = require("mongoose");

let connectionPromise = null;

async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI missing");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000
    })
    .then(() => {
      console.log("MongoDB Connected Successfully");
      return mongoose.connection;
    })
    .finally(() => {
      connectionPromise = null;
    });
  }

  return connectionPromise;
}

module.exports = connectDB;
