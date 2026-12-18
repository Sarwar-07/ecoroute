import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notification.service.js";

export async function getMyNotificationsHandler(req, res, next) {
  try {
    const unreadOnly = req.query.unreadOnly === "true";
    const limit = req.query.limit ? Number(req.query.limit) : 50;

    const result = await listMyNotifications(req.user.id, {
      unreadOnly,
      limit,
    });

    return res.status(200).json({
      success: true,
      unreadCount: result.unreadCount,
      count: result.notifications.length,
      notifications: result.notifications,
    });
  } catch (error) {
    return next(error);
  }
}

export async function markNotificationReadHandler(req, res, next) {
  try {
    const notification = await markNotificationRead({
      id: req.params.id,
      userId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      notification,
    });
  } catch (error) {
    return next(error);
  }
}

export async function markAllNotificationsReadHandler(req, res, next) {
  try {
    const result = await markAllNotificationsRead(req.user.id);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}
