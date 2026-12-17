import mongoose from "mongoose";
import env from "./env.js";

let isConnected = false;

export const connectDB = async () => {
  if (isConnected) {
    return mongoose.connection;
  }

  if (!env.MONGODB_URI) {
    console.warn("[DB] MONGODB_URI is not set. Skipping database connection.");
    return null;
  }

  const connection = await mongoose.connect(env.MONGODB_URI, {
    dbName: env.DB_NAME,
  });

  isConnected = connection.connections[0]?.readyState === 1;
  return connection;
};

export default connectDB;
