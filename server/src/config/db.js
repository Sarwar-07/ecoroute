import dns from "node:dns";
import mongoose from "mongoose";
import env from "./env.js";

const globalForMongoose = globalThis;

if (!globalForMongoose.__ecoRouteMongoose) {
  globalForMongoose.__ecoRouteMongoose = {
    conn: null,
    promise: null,
  };
}

const cached = globalForMongoose.__ecoRouteMongoose;

export const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI || env.MONGODB_URI;
  const dbName = process.env.DB_NAME || env.DB_NAME || "ecoroute_db";

  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (uri.startsWith("mongodb+srv://")) {
    try {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    } catch {
      // Ignore DNS override failures on restricted environments
    }
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        dbName,
        bufferCommands: false,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
};

export default connectDB;
