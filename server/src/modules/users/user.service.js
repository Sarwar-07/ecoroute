import mongoose from "mongoose";
import connectDB from "../../config/db.js";

export function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function buildUserIdQuery(id) {
  const sub = String(id || "").trim();
  if (!sub) return null;

  return mongoose.Types.ObjectId.isValid(sub)
    ? {
        $or: [
          { _id: new mongoose.Types.ObjectId(sub) },
          { _id: sub },
          { id: sub },
        ],
      }
    : { $or: [{ _id: sub }, { id: sub }] };
}

export function sanitizeUser(doc) {
  if (!doc) return null;
  return {
    id: doc._id ? doc._id.toString() : String(doc.id),
    name: doc.name || "",
    email: doc.email || "",
    phone: doc.phone || "",
    image: doc.image || "",
    role: doc.role || "customer",
    isActive: doc.isActive !== false,
    emailVerified: Boolean(doc.emailVerified),
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
  };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function findUserById(id) {
  const query = buildUserIdQuery(id);
  if (!query) return null;

  await connectDB();
  const doc = await mongoose.connection.db
    .collection("user")
    .findOne(query, { projection: { password: 0 } });
  return sanitizeUser(doc);
}

export async function findUsersByIds(ids = []) {
  const uniqueIds = [...new Set(ids.filter(Boolean).map(String))];
  if (uniqueIds.length === 0) return new Map();

  await connectDB();
  const objectIds = uniqueIds
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const docs = await mongoose.connection.db
    .collection("user")
    .find(
      {
        $or: [
          ...(objectIds.length > 0 ? [{ _id: { $in: objectIds } }] : []),
          { _id: { $in: uniqueIds } },
          { id: { $in: uniqueIds } },
        ],
      },
      { projection: { password: 0 } }
    )
    .toArray();

  const map = new Map();
  for (const doc of docs) {
    const sanitized = sanitizeUser(doc);
    if (sanitized) {
      map.set(sanitized.id, sanitized);
    }
  }
  return map;
}

export async function updateMyProfile(userId, { name, phone, image }) {
  const query = buildUserIdQuery(userId);
  if (!query) {
    throw createHttpError(400, "Invalid user ID");
  }

  await connectDB();
  const usersCollection = mongoose.connection.db.collection("user");

  const updates = {
    updatedAt: new Date(),
  };

  if (name !== undefined) {
    updates.name = name;
  }
  if (phone !== undefined) {
    updates.phone = phone;
  }
  if (image !== undefined) {
    updates.image = image;
  }

  await usersCollection.updateOne(query, {
    $set: updates,
  });

  const updated = await usersCollection.findOne(query, {
    projection: { password: 0 },
  });
  if (!updated) {
    throw createHttpError(404, "User not found");
  }

  return sanitizeUser(updated);
}

export async function listUsers({ role = "", search = "", activeOnly = false }) {
  await connectDB();

  const filter = {};
  if (role) {
    filter.role = role;
  }
  if (activeOnly) {
    filter.isActive = { $ne: false };
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const docs = await mongoose.connection.db
    .collection("user")
    .find(filter, { projection: { password: 0 } })
    .sort({ createdAt: -1 })
    .toArray();

  return docs.map(sanitizeUser);
}

export async function updateUserRole({ targetId, role, actorId }) {
  if (String(targetId) === String(actorId)) {
    throw createHttpError(400, "You cannot change your own role");
  }

  const query = buildUserIdQuery(targetId);
  if (!query) {
    throw createHttpError(400, "Invalid user ID");
  }

  await connectDB();
  const usersCollection = mongoose.connection.db.collection("user");
  const existing = await usersCollection.findOne(query, {
    projection: { password: 0 },
  });

  if (!existing) {
    throw createHttpError(404, "User not found");
  }

  await usersCollection.updateOne(
    { _id: existing._id },
    { $set: { role, updatedAt: new Date() } }
  );

  const updated = await usersCollection.findOne(
    { _id: existing._id },
    { projection: { password: 0 } }
  );
  return sanitizeUser(updated);
}

export async function updateUserStatus({ targetId, isActive, actorId }) {
  if (String(targetId) === String(actorId) && isActive === false) {
    throw createHttpError(400, "You cannot deactivate your own account");
  }

  const query = buildUserIdQuery(targetId);
  if (!query) {
    throw createHttpError(400, "Invalid user ID");
  }

  await connectDB();
  const usersCollection = mongoose.connection.db.collection("user");
  const existing = await usersCollection.findOne(query, {
    projection: { password: 0 },
  });

  if (!existing) {
    throw createHttpError(404, "User not found");
  }

  await usersCollection.updateOne(
    { _id: existing._id },
    { $set: { isActive, updatedAt: new Date() } }
  );

  const updated = await usersCollection.findOne(
    { _id: existing._id },
    { projection: { password: 0 } }
  );
  return sanitizeUser(updated);
}
