import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import Notification from "./notification.model.js";

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function createNotification({
  recipientId,
  role,
  title,
  message,
  type = "INFO",
  relatedRequestId = null,
}) {
  await connectDB();
  return Notification.create({
    recipientId: String(recipientId),
    role,
    title,
    message,
    type,
    relatedRequestId,
  });
}

export async function notifySafely(payload) {
  try {
    return await createNotification(payload);
  } catch (error) {
    console.error("[Notifications] Failed to persist notification:", error);
    return null;
  }
}

export async function notifyAdmins({
  title,
  message,
  type = "INFO",
  relatedRequestId = null,
}) {
  try {
    await connectDB();
    const admins = await mongoose.connection.db
      .collection("user")
      .find(
        { role: "admin", isActive: { $ne: false } },
        { projection: { _id: 1, id: 1 } }
      )
      .toArray();

    if (admins.length === 0) return [];

    const docs = admins.map((admin) => ({
      recipientId: admin._id ? admin._id.toString() : String(admin.id),
      role: "admin",
      title,
      message,
      type,
      relatedRequestId,
      isRead: false,
    }));

    return await Notification.insertMany(docs);
  } catch (error) {
    console.error("[Notifications] Failed to notify admins:", error);
    return [];
  }
}

export async function listMyNotifications(
  userId,
  { unreadOnly = false, limit = 50 } = {}
) {
  await connectDB();

  const filter = { recipientId: String(userId) };
  if (unreadOnly) {
    filter.isRead = false;
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean(),
    Notification.countDocuments({
      recipientId: String(userId),
      isRead: false,
    }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationRead({ id, userId }) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, "Invalid notification ID");
  }

  await connectDB();
  const notification = await Notification.findById(id);

  if (!notification) {
    throw createHttpError(404, "Notification not found");
  }

  if (String(notification.recipientId) !== String(userId)) {
    throw createHttpError(
      403,
      "Forbidden: you cannot modify another user's notification"
    );
  }

  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }

  return notification.toObject();
}

export async function markAllNotificationsRead(userId) {
  await connectDB();
  const result = await Notification.updateMany(
    { recipientId: String(userId), isRead: false },
    { $set: { isRead: true } }
  );
  return { modifiedCount: result.modifiedCount || 0 };
}
