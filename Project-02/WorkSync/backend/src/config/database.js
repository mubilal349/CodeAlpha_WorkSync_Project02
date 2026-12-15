import mongoose from "mongoose";
import { env } from "./env.js";

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("WorkSync database connected successfully!");

    return connection;
  } catch (error) {
    console.error("WorkSync database connection failed:", error.message);
    throw error;
  }
};

export default connectDB;
