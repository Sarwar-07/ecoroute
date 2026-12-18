import {
  getAdminAnalytics,
  getOperatorAnalytics,
} from "./analytics.service.js";

export async function getAdminAnalyticsHandler(req, res, next) {
  try {
    const analytics = await getAdminAnalytics();
    return res.status(200).json({
      success: true,
      analytics,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOperatorAnalyticsHandler(req, res, next) {
  try {
    const analytics = await getOperatorAnalytics(req.user.id);
    return res.status(200).json({
      success: true,
      analytics,
    });
  } catch (error) {
    return next(error);
  }
}
