import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getRazorpayConfig } from "@/config/razorpay.config";
import { createModuleLogger } from "@/config/logger.config";

const logger = createModuleLogger("razorpay.client");

let cachedClient: Razorpay | null = null;

function getClient(): Razorpay {
  if (cachedClient) return cachedClient;

  const config = getRazorpayConfig();
  cachedClient = new Razorpay({ key_id: config.RAZORPAY_KEY_ID, key_secret: config.RAZORPAY_KEY_SECRET });
  return cachedClient;
}

export interface CreateOrderInput {
  amountInPaise: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface CreateSubscriptionInput {
  razorpayPlanId: string;
  totalCount: number;
  customerNotify?: boolean;
  notes?: Record<string, string>;
}

/**
 * Thin wrapper around the Razorpay SDK. Business logic (modules/payments,
 * modules/subscriptions) calls this — never the SDK directly — so swapping
 * or upgrading the payment provider stays isolated to this file.
 */
export const razorpayClient = {
  async createOrder(input: CreateOrderInput) {
    const client = getClient();
    const order = await client.orders.create({
      amount: input.amountInPaise,
      currency: input.currency,
      receipt: input.receipt,
      notes: input.notes,
    });
    logger.info({ orderId: order.id, amount: input.amountInPaise }, "Razorpay order created");
    return order;
  },

  async createSubscription(input: CreateSubscriptionInput) {
    const client = getClient();
    const subscription = await client.subscriptions.create({
      plan_id: input.razorpayPlanId,
      total_count: input.totalCount,
      customer_notify: input.customerNotify ? 1 : 0,
      notes: input.notes,
    });
    logger.info({ subscriptionId: subscription.id }, "Razorpay subscription created");
    return subscription;
  },

  async cancelSubscription(razorpaySubscriptionId: string, cancelAtCycleEnd: boolean) {
    const client = getClient();
    return client.subscriptions.cancel(razorpaySubscriptionId, cancelAtCycleEnd);
  },

  /** Verifies the signature returned to the frontend after checkout (order + payment id pair). */
  verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
    const config = getRazorpayConfig();
    const expected = createHmac("sha256", config.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    return safeCompare(expected, signature);
  },

  /** Verifies the `X-Razorpay-Signature` header on incoming webhook requests. */
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
    const config = getRazorpayConfig();
    const expected = createHmac("sha256", config.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");

    return safeCompare(expected, signatureHeader);
  },
};

function safeCompare(expected: string, actual: string): boolean {
  const expectedBuffer = Buffer.from(expected, "utf8");
  const actualBuffer = Buffer.from(actual, "utf8");

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, actualBuffer);
}

export type RazorpayClient = typeof razorpayClient;
