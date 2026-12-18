import dns from "node:dns";
import { MongoClient } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";

try {
  dns.setDefaultResultOrder?.("ipv4first");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {
  // Ignore DNS override failures on restricted environments
}

const globalForAuth = globalThis;

function getMongoClientAndDb() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME || "ecoroute_db";

  if (!uri) {
    throw new Error("MONGODB_URI is not configured in client environment");
  }

  if (!globalForAuth.__ecoRouteMongoClient) {
    globalForAuth.__ecoRouteMongoClient = new MongoClient(uri);
  }

  const client = globalForAuth.__ecoRouteMongoClient;
  const db = client.db(dbName);

  return { client, db };
}

export function getAuth() {
  if (globalForAuth.__ecoRouteAuth) {
    return globalForAuth.__ecoRouteAuth;
  }

  const { client, db } = getMongoClientAndDb();

  const socialProviders = {};
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
    };
  }

  globalForAuth.__ecoRouteAuth = betterAuth({
    database: mongodbAdapter(db, { client }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: {
      enabled: true,
    },
    socialProviders,
    user: {
      additionalFields: {
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
        },
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
      },
    },
    plugins: [
      admin({
        defaultRole: "customer",
        adminRoles: ["admin"],
      }),
      nextCookies(),
    ],
  });

  return globalForAuth.__ecoRouteAuth;
}

export const auth = {
  get handler() {
    return getAuth().handler;
  },
  get api() {
    return getAuth().api;
  },
};

export default auth;
