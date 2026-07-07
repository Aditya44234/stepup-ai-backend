import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/modules/payments/payment.repository", () => ({
  paymentRepository: {
    findByRazorpayOrderId: vi.fn(),
    markCaptured: vi.fn(),
    markFailed: vi.fn(),
  },
  webhookEventRepository: {
    recordIfNew: vi.fn(),
  },
}));

vi.mock("@/modules/subscriptions/subscription.service", () => ({
  subscriptionService: {
    activate: vi.fn(),
    updateStatusByRazorpaySubscriptionId: vi.fn(),
  },
}));

vi.mock("@/modules/invoices/invoice.service", () => ({
  invoiceService: {
    generateForPayment: vi.fn(),
  },
}));

vi.mock("@/payments/webhook.handler", () => ({
  webhookHandler: {
    verifyAndParse: vi.fn(),
  },
}));

vi.mock("@/payments/razorpay.client", () => ({
  razorpayClient: {
    createOrder: vi.fn(),
  },
}));

const { paymentRepository, webhookEventRepository } = await import("@/modules/payments/payment.repository");
const { subscriptionService } = await import("@/modules/subscriptions/subscription.service");
const { invoiceService } = await import("@/modules/invoices/invoice.service");
const { webhookHandler } = await import("@/payments/webhook.handler");
const { paymentService } = await import("@/modules/payments/payment.service");

describe("paymentService.processWebhook (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ignores a duplicate webhook event without reprocessing", async () => {
    vi.mocked(webhookHandler.verifyAndParse).mockReturnValueOnce({
      event: { event: "payment.captured", payload: {} } as never,
      dedupeKey: "payment.captured:pay_123",
    });
    vi.mocked(webhookEventRepository.recordIfNew).mockResolvedValueOnce(false);

    const result = await paymentService.processWebhook("{}", "valid-signature");

    expect(result.processed).toBe(false);
    expect(paymentRepository.findByRazorpayOrderId).not.toHaveBeenCalled();
  });

  it("activates a subscription and generates an invoice on payment.captured", async () => {
    vi.mocked(webhookHandler.verifyAndParse).mockReturnValueOnce({
      event: {
        event: "payment.captured",
        payload: {
          payment: {
            entity: { id: "pay_123", order_id: "order_123", status: "captured", amount: 29900, currency: "INR" },
          },
        },
      } as never,
      dedupeKey: "payment.captured:pay_123",
    });
    vi.mocked(webhookEventRepository.recordIfNew).mockResolvedValueOnce(true);
    vi.mocked(paymentRepository.findByRazorpayOrderId)
      .mockResolvedValueOnce({ _id: "payment-1", userId: "user-1", planId: "plan-1" } as never)
      .mockResolvedValueOnce({ _id: "payment-1", userId: "user-1", planId: "plan-1" } as never);

    const result = await paymentService.processWebhook("{}", "valid-signature");

    expect(result.processed).toBe(true);
    expect(paymentRepository.markCaptured).toHaveBeenCalledWith("order_123", "pay_123", null);
    expect(subscriptionService.activate).toHaveBeenCalledWith("user-1", "plan-1", expect.any(Date), expect.any(Date));
    expect(invoiceService.generateForPayment).toHaveBeenCalled();
  });

  it("marks a payment failed on payment.failed without touching subscriptions", async () => {
    vi.mocked(webhookHandler.verifyAndParse).mockReturnValueOnce({
      event: {
        event: "payment.failed",
        payload: {
          payment: { entity: { id: "pay_456", order_id: "order_456", status: "failed", amount: 29900, currency: "INR" } },
        },
      } as never,
      dedupeKey: "payment.failed:pay_456",
    });
    vi.mocked(webhookEventRepository.recordIfNew).mockResolvedValueOnce(true);

    await paymentService.processWebhook("{}", "valid-signature");

    expect(paymentRepository.markFailed).toHaveBeenCalledWith("order_456", "failed");
    expect(subscriptionService.activate).not.toHaveBeenCalled();
  });
});
