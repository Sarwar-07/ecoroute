import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.string().trim().min(1).default("development"),
  MONGODB_URI: z.string().default(""),
  DB_NAME: z.string().trim().min(1).default("ecoroute_db"),
  CLIENT_URL: z.string().trim().min(1).default("http://localhost:3000"),
  JWT_SECRET: z.string().default(""),
  STRIPE_SECRET_KEY: z.string().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  CLOUDINARY_CLOUD_NAME: z.string().default(""),
  CLOUDINARY_API_KEY: z.string().default(""),
  CLOUDINARY_API_SECRET: z.string().default(""),
  GEMINI_API_KEY: z.string().default(""),
  GEMINI_MODEL: z.string().default(""),
});

const parsed = envSchema.safeParse(process.env);

export const env = parsed.success
  ? parsed.data
  : {
      PORT: Number(process.env.PORT) || 5000,
      NODE_ENV: process.env.NODE_ENV || "development",
      MONGODB_URI: process.env.MONGODB_URI || "",
      DB_NAME: process.env.DB_NAME || "ecoroute_db",
      CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
      JWT_SECRET: process.env.JWT_SECRET || "",
      STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || "",
      STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || "",
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
      GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
      GEMINI_MODEL: process.env.GEMINI_MODEL || "",
    };

export default env;
