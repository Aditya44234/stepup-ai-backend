import type { SubscriptionStatus } from "@/database/models/subscription.model";

/**
 * Maps Razorpay's subscription status vocabulary onto our own
 * `SubscriptionStatus` enum. Kept in the payments infra layer (not
 * `modules/subscriptions`) since it's provider-specific translation, not a
 * business rule — if the provider changes, only this mapping changes.
 */
const RAZORPAY_STATUS_MAP: Record<string, SubscriptionStatus> = {
  created: "pending",
  authenticated: "pending",
  active: "active",
  pending: "past_due",
  halted: "past_due",
  cancelled: "cancelled",
  completed: "expired",
  expired: "expired",
};

export function mapRazorpaySubscriptionStatus(razorpayStatus: string): SubscriptionStatus {
  return RAZORPAY_STATUS_MAP[razorpayStatus] ?? "pending";
}

/** Razorpay expects total billing cycles up-front; 12 covers a year regardless of monthly/yearly cadence at the plan level. */
export function computeTotalBillingCycles(): number {
  return 12;
}
