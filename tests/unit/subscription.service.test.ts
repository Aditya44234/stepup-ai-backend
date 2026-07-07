import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/modules/subscriptions/subscription.repository", () => ({
  subscriptionRepository: {
    findByUserId: vi.fn(),
  },
}));

vi.mock("@/modules/plans/plan.repository", () => ({
  planRepository: {
    findById: vi.fn(),
  },
}));

vi.mock("@/payments/razorpay.client", () => ({
  razorpayClient: { cancelSubscription: vi.fn() },
}));

const { subscriptionRepository } = await import("@/modules/subscriptions/subscription.repository");
const { planRepository } = await import("@/modules/plans/plan.repository");
const { subscriptionService } = await import("@/modules/subscriptions/subscription.service");

describe("subscriptionService.isPremiumActive (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns false when the user has no subscription record", async () => {
    vi.mocked(subscriptionRepository.findByUserId).mockResolvedValueOnce(null);

    const result = await subscriptionService.isPremiumActive("user-1", "student");
    expect(result).toBe(false);
  });

  it("returns false when the plan tier is free even if status is active", async () => {
    vi.mocked(subscriptionRepository.findByUserId).mockResolvedValueOnce({
      _id: "sub-1",
      planId: "plan-1",
      status: "active",
      currentPeriodEnd: null,
    } as never);
    vi.mocked(planRepository.findById).mockResolvedValueOnce({ _id: "plan-1", tier: "free", role: "student" } as never);

    const result = await subscriptionService.isPremiumActive("user-1", "student");
    expect(result).toBe(false);
  });

  it("returns false when the premium plan's role does not match the caller's role", async () => {
    vi.mocked(subscriptionRepository.findByUserId).mockResolvedValueOnce({
      _id: "sub-1",
      planId: "plan-1",
      status: "active",
      currentPeriodEnd: null,
    } as never);
    vi.mocked(planRepository.findById).mockResolvedValueOnce({ _id: "plan-1", tier: "premium", role: "recruiter" } as never);

    const result = await subscriptionService.isPremiumActive("user-1", "student");
    expect(result).toBe(false);
  });

  it("returns false when the premium subscription's period has already ended", async () => {
    vi.mocked(subscriptionRepository.findByUserId).mockResolvedValueOnce({
      _id: "sub-1",
      planId: "plan-1",
      status: "active",
      currentPeriodEnd: new Date(Date.now() - 1000),
    } as never);
    vi.mocked(planRepository.findById).mockResolvedValueOnce({ _id: "plan-1", tier: "premium", role: "student" } as never);

    const result = await subscriptionService.isPremiumActive("user-1", "student");
    expect(result).toBe(false);
  });

  it("returns true for an active, non-expired, correctly-scoped premium plan", async () => {
    vi.mocked(subscriptionRepository.findByUserId).mockResolvedValueOnce({
      _id: "sub-1",
      planId: "plan-1",
      status: "active",
      currentPeriodEnd: new Date(Date.now() + 86_400_000),
    } as never);
    vi.mocked(planRepository.findById).mockResolvedValueOnce({ _id: "plan-1", tier: "premium", role: "student" } as never);

    const result = await subscriptionService.isPremiumActive("user-1", "student");
    expect(result).toBe(true);
  });
});
