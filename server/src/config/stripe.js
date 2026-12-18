import Stripe from "stripe";
import env from "./env.js";

function getStripeKey() {
  return process.env.STRIPE_SECRET_KEY || env.STRIPE_SECRET_KEY || "";
}

let stripeInstance = getStripeKey() ? new Stripe(getStripeKey()) : null;

export function getStripe() {
  const key = getStripeKey();
  if (!key) {
    const err = new Error("Stripe is not configured on the server");
    err.statusCode = 503;
    throw err;
  }

  if (!stripeInstance) {
    stripeInstance = new Stripe(key);
  }

  return stripeInstance;
}

export const stripe = stripeInstance;

export default stripe;
