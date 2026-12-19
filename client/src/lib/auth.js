import dns from "node:dns";
import { MongoClient } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";

try {
  dns.setDefaultResultOrder?.("ipv4first");
  if (process.platform === "win32" && !process.env.VERCEL) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
} catch {
  // Ignore DNS override failures on restricted environments
}

const globalForAuth = globalThis;

if (!globalForAuth.__ecoRouteAuthCache) {
  globalForAuth.__ecoRouteAuthCache = {
    client: null,
    connectPromise: null,
    auth: null,
    uri: null,
    dbName: null,
  };
}

const authCache = globalForAuth.__ecoRouteAuthCache;

function isClientTopologyClosed(client) {
  if (!client) {
    return true;
  }
  if (client.s?.hasBeenClosed) {
    return true;
  }
  const topology = client.topology;
  if (!topology) {
    return false;
  }
  if (typeof topology.isDestroyed === "function" && topology.isDestroyed()) {
    return true;
  }
  const state = topology.s?.state;
  return state === "closed" || state === "closing";
}

function resetAuthCache(targetClient) {
  if (targetClient && authCache.client !== targetClient) {
    return;
  }
  authCache.client = null;
  authCache.connectPromise = null;
  authCache.auth = null;
  authCache.uri = null;
  authCache.dbName = null;
}

async function getConnectedMongoClientAndDb() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME || "ecoroute_db";

  if (!uri) {
    throw new Error("MONGODB_URI is not configured in client environment");
  }

  if (
    authCache.client &&
    (authCache.uri !== uri ||
      authCache.dbName !== dbName ||
      isClientTopologyClosed(authCache.client))
  ) {
    resetAuthCache(authCache.client);
  }

  if (!authCache.client || !authCache.connectPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 20000,
      maxPoolSize: 10,
      maxIdleTimeMS: 60000,
    });

    client.on("topologyClosed", () => resetAuthCache(client));
    client.on("close", () => resetAuthCache(client));

    authCache.client = client;
    authCache.uri = uri;
    authCache.dbName = dbName;
    authCache.auth = null;
    authCache.connectPromise = client.connect().catch((error) => {
      resetAuthCache(client);
      throw error;
    });
  }

  const connectedClient = await authCache.connectPromise;

  if (isClientTopologyClosed(connectedClient)) {
    resetAuthCache(connectedClient);
    throw new Error("MongoDB topology was closed before initializing auth");
  }

  return { client: connectedClient, db: connectedClient.db(dbName) };
}

function createAuthInstance(client, db) {
  const socialProviders = {};
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
    };
  }

  return betterAuth({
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
}

export async function getAuth() {
  const { client, db } = await getConnectedMongoClientAndDb();

  if (authCache.auth && authCache.client === client) {
    return authCache.auth;
  }

  const instance = createAuthInstance(client, db);
  if (authCache.client === client) {
    authCache.auth = instance;
  }

  return instance;
}

export const auth = {
  async handler(request) {
    const instance = await getAuth();
    return instance.handler(request);
  },
  api: new Proxy(
    {},
    {
      get(_target, prop) {
        return async (...args) => {
          const instance = await getAuth();
          const method = instance.api[prop];
          return typeof method === "function" ? method(...args) : method;
        };
      },
    }
  ),
};

export default auth;
