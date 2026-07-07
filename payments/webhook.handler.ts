import { z } from "zod";
import { razorpayClient } from "@/payments/razorpay.client";
import { UnauthorizedError, ValidationError } from "@/shared/errors";

const paymentEntitySchema = z
  .object({
    id: z.string(),
    order_id: z.string().optional(),
    status: z.string(),
    amount: z.number(),
    currency: z.string(),
    notes: z.record(z.string()).optional(),
  })
  .passthrough();

const subscriptionEntitySchema = z
  .object({
    id: z.string(),
    status: z.string(),
    current_start: z.number().optional(),
    current_end: z.number().optional(),
    notes: z.record(z.string()).optional(),
  })
  .passthrough();

const webhookPayloadSchema = z
  .object({
    event: z.string(),
    created_at: z.number().optional(),
    payload: z
      .object({
        payment: z.object({ entity: paymentEntitySchema }).optional(),
        subscription: z.object({ entity: subscriptionEntitySchema }).optional(),
      })
      .passthrough(),
  })
  .passthrough();

export type RazorpayWebhookEvent = z.infer<typeof webhookPayloadSchema>;

export interface VerifiedWebhookEvent {
  event: RazorpayWebhookEvent;
  dedupeKey: string;
}

export const webhookHandler = {
  /**
   * Verifies the HMAC signature against the raw request body (never the
   * re-serialized JSON, since that can alter whitespace/key order and break
   * the signature) and returns a parsed, typed event plus a stable
   * idempotency key derived from the event type + primary entity id.
   */
  verifyAndParse(rawBody: string, signatureHeader: string | null): VerifiedWebhookEvent {
    if (!signatureHeader) {
      throw new UnauthorizedError("Missing Razorpay webhook signature");
    }

    const isValid = razorpayClient.verifyWebhookSignature(rawBody, signatureHeader);
    if (!isValid) {
      throw new UnauthorizedError("Invalid Razorpay webhook signature");
    }

    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      throw new ValidationError("Webhook body is not valid JSON");
    }

    const parsed = webhookPayloadSchema.safeParse(json);
    if (!parsed.success) {
      throw new ValidationError("Webhook payload does not match the expected Razorpay shape", parsed.error.flatten());
    }

    const entityId =
      parsed.data.payload.payment?.entity.id ?? parsed.data.payload.subscription?.entity.id ?? "unknown";

    return {
      event: parsed.data,
      dedupeKey: `${parsed.data.event}:${entityId}`,
    };
  },
};

export type WebhookHandler = typeof webhookHandler;
