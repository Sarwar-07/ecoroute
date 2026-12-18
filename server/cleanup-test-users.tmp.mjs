import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, ".env"),
});

const { default: connectDB } = await import("./src/config/db.js");

const TARGET_EMAILS = ["nayemwebdeb@gmail.com", "svenbrunner000@gmail.com"];
const PROTECTED_EMAILS = new Set([
  "admin@ecoroute.com",
  "operator@ecoroute.com",
  "customer@ecoroute.com",
]);

const isExecute = process.argv.includes("--execute");

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function withTimeout(promise, ms, label) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() =>
    clearTimeout(timer)
  );
}

const emailRegexes = TARGET_EMAILS.map(
  (email) => new RegExp(`^${escapeRegex(email)}$`, "i")
);
const protectedRegexes = [...PROTECTED_EMAILS].map(
  (email) => new RegExp(`^${escapeRegex(email)}$`, "i")
);

let mongooseInstance;

try {
  mongooseInstance = await withTimeout(connectDB(), 12000, "MongoDB connection");
  const db = mongooseInstance.connection.db;

  const collectionsInfo = await db.listCollections().toArray();
  const collectionNames = collectionsInfo.map((c) => c.name).sort();
  const hasCollection = (name) => collectionNames.includes(name);

  console.log(
    "=== MODE:",
    isExecute ? "EXECUTE (DELETING)" : "DRY RUN (READ ONLY)",
    "==="
  );
  console.log("Database:", db.databaseName);
  console.log("Collections:", collectionNames);

  // 1. Locate target users by exact email
  const matchedUsers = hasCollection("user")
    ? await db
        .collection("user")
        .find(
          { email: { $in: emailRegexes } },
          { projection: { _id: 1, id: 1, name: 1, email: 1, role: 1 } }
        )
        .toArray()
    : [];

  for (const user of matchedUsers) {
    const lowerEmail = String(user.email || "").toLowerCase();
    if (PROTECTED_EMAILS.has(lowerEmail)) {
      throw new Error(`SAFETY ABORT: Matched protected user ${lowerEmail}`);
    }
  }

  const userObjectIds = matchedUsers.map((u) => u._id);
  const userIdStrings = [
    ...new Set(
      matchedUsers.flatMap((u) =>
        [String(u._id), u.id ? String(u.id) : null].filter(Boolean)
      )
    ),
  ];
  const userIdAll = [...userObjectIds, ...userIdStrings];

  // 2. Build queries strictly for those two user IDs / emails
  const accountQuery =
    userIdAll.length > 0 ? { userId: { $in: userIdAll } } : null;
  const sessionQuery =
    userIdAll.length > 0 ? { userId: { $in: userIdAll } } : null;

  const pickupOr = [{ customerEmail: { $in: emailRegexes } }];
  if (userIdAll.length > 0) {
    pickupOr.push({ customerId: { $in: userIdAll } });
  }
  const pickupQuery = { $or: pickupOr };

  const matchedPickups = hasCollection("pickups")
    ? await db
        .collection("pickups")
        .find(pickupQuery, {
          projection: {
            _id: 1,
            requestNumber: 1,
            customerEmail: 1,
            requestStatus: 1,
            status: 1,
            paymentStatus: 1,
          },
        })
        .toArray()
    : [];

  for (const pickup of matchedPickups) {
    const lowerEmail = String(pickup.customerEmail || "").toLowerCase();
    if (PROTECTED_EMAILS.has(lowerEmail)) {
      throw new Error(
        `SAFETY ABORT: Matched pickup belonging to protected email ${lowerEmail}`
      );
    }
  }

  const pickupIds = matchedPickups.map((p) => p._id);
  const pickupIdAll = [...pickupIds, ...pickupIds.map(String)];

  // Check if either test user is assigned as operator on any other pickups
  const assignedAsOperatorPickups =
    hasCollection("pickups") && userIdAll.length > 0
      ? await db
          .collection("pickups")
          .find(
            { assignedOperatorId: { $in: userIdAll } },
            { projection: { _id: 1, requestNumber: 1, customerEmail: 1 } }
          )
          .toArray()
      : [];

  const transactionOr = [];
  if (pickupIdAll.length > 0) {
    transactionOr.push({ pickupId: { $in: pickupIdAll } });
  }
  if (userIdAll.length > 0) {
    transactionOr.push({ customerId: { $in: userIdAll } });
  }
  const transactionQuery =
    transactionOr.length > 0 ? { $or: transactionOr } : null;

  const notificationOr = [];
  if (userIdAll.length > 0) {
    notificationOr.push({ recipientId: { $in: userIdAll } });
  }
  if (pickupIdAll.length > 0) {
    notificationOr.push({ relatedRequestId: { $in: pickupIdAll } });
  }
  const notificationQuery =
    notificationOr.length > 0 ? { $or: notificationOr } : null;

  const countsToDelete = {
    user: matchedUsers.length,
    account:
      hasCollection("account") && accountQuery
        ? await db.collection("account").countDocuments(accountQuery)
        : 0,
    session:
      hasCollection("session") && sessionQuery
        ? await db.collection("session").countDocuments(sessionQuery)
        : 0,
    pickups: matchedPickups.length,
    transactions:
      hasCollection("transactions") && transactionQuery
        ? await db.collection("transactions").countDocuments(transactionQuery)
        : 0,
    notifications:
      hasCollection("notifications") && notificationQuery
        ? await db.collection("notifications").countDocuments(notificationQuery)
        : 0,
  };

  // Sanity check for untouched protected records
  const protectedUsers = hasCollection("user")
    ? await db
        .collection("user")
        .find(
          { email: { $in: protectedRegexes } },
          { projection: { _id: 1, email: 1, role: 1 } }
        )
        .toArray()
    : [];

  const demoCustomer = protectedUsers.find(
    (u) => String(u.email || "").toLowerCase() === "customer@ecoroute.com"
  );
  const demoCustomerIds = demoCustomer
    ? [demoCustomer._id, String(demoCustomer._id)]
    : [];

  const demoCustomerPickups =
    hasCollection("pickups") && demoCustomerIds.length > 0
      ? await db
          .collection("pickups")
          .countDocuments({
            $or: [
              { customerEmail: /^customer@ecoroute\.com$/i },
              { customerId: { $in: demoCustomerIds } },
            ],
          })
      : 0;

  const demoCustomerTransactions =
    hasCollection("transactions") && demoCustomerIds.length > 0
      ? await db
          .collection("transactions")
          .countDocuments({ customerId: { $in: demoCustomerIds } })
      : 0;

  const masterCounts = {
    protectedUsers: protectedUsers.map((u) => ({
      id: String(u._id),
      email: u.email,
      role: u.role,
    })),
    demoCustomerPickups,
    demoCustomerTransactions,
    wasteCategories: hasCollection("wasteCategories")
      ? await db.collection("wasteCategories").countDocuments({})
      : 0,
    serviceAreas: hasCollection("serviceAreas")
      ? await db.collection("serviceAreas").countDocuments({})
      : 0,
    recyclingCenters: hasCollection("recyclingCenters")
      ? await db.collection("recyclingCenters").countDocuments({})
      : 0,
  };

  console.log("\n=== Matched Users ===");
  console.log(
    JSON.stringify(
      matchedUsers.map((u) => ({
        _id: String(u._id),
        name: u.name || "",
        email: u.email,
        role: u.role || "customer",
      })),
      null,
      2
    )
  );

  console.log("\n=== Matched Pickups ===");
  console.log(
    JSON.stringify(
      matchedPickups.map((p) => ({
        _id: String(p._id),
        requestNumber: p.requestNumber || null,
        customerEmail: p.customerEmail,
        requestStatus: p.requestStatus || p.status || null,
        paymentStatus: p.paymentStatus || null,
      })),
      null,
      2
    )
  );

  console.log("\n=== Pickups Assigned As Operator (NOT Deleted) ===");
  console.log(
    JSON.stringify(
      {
        count: assignedAsOperatorPickups.length,
        pickups: assignedAsOperatorPickups.map((p) => ({
          _id: String(p._id),
          requestNumber: p.requestNumber || null,
          customerEmail: p.customerEmail,
        })),
      },
      null,
      2
    )
  );

  console.log("\n=== Matching Counts To Delete ===");
  console.log(JSON.stringify(countsToDelete, null, 2));

  console.log("\n=== Untouched Protected Records (Sanity Check) ===");
  console.log(JSON.stringify(masterCounts, null, 2));

  if (isExecute) {
    console.log("\n=== Executing Deletions ===");
    const deleted = {};

    deleted.notifications =
      hasCollection("notifications") && notificationQuery
        ? (await db.collection("notifications").deleteMany(notificationQuery))
            .deletedCount
        : 0;

    deleted.transactions =
      hasCollection("transactions") && transactionQuery
        ? (await db.collection("transactions").deleteMany(transactionQuery))
            .deletedCount
        : 0;

    deleted.pickups = hasCollection("pickups")
      ? (await db.collection("pickups").deleteMany(pickupQuery)).deletedCount
      : 0;

    deleted.session =
      hasCollection("session") && sessionQuery
        ? (await db.collection("session").deleteMany(sessionQuery)).deletedCount
        : 0;

    deleted.account =
      hasCollection("account") && accountQuery
        ? (await db.collection("account").deleteMany(accountQuery)).deletedCount
        : 0;

    deleted.user =
      hasCollection("user") && userObjectIds.length > 0
        ? (
            await db
              .collection("user")
              .deleteMany({ _id: { $in: userObjectIds } })
          ).deletedCount
        : 0;

    console.log("Deleted counts:", JSON.stringify(deleted, null, 2));

    const remaining = {};
    for (const name of collectionNames) {
      remaining[name] = await db.collection(name).countDocuments({});
    }
    console.log(
      "Remaining document counts:",
      JSON.stringify(remaining, null, 2)
    );
  }
} finally {
  if (mongooseInstance) {
    await mongooseInstance.disconnect();
  }
}
