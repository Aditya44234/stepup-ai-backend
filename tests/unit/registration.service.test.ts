import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/modules/event-registrations/registration.repository", () => ({
  registrationRepository: {
    create: vi.fn(),
    findByEventAndUser: vi.fn(),
    reactivate: vi.fn(),
    cancel: vi.fn(),
    findOldestWaitlisted: vi.fn(),
    markAttended: vi.fn(),
  },
}));

vi.mock("@/modules/events/event.repository", () => ({
  eventRepository: {
    findById: vi.fn(),
    findByIdAndOrganizer: vi.fn(),
    incrementRegisteredCount: vi.fn(),
    incrementWaitlistCount: vi.fn(),
  },
}));

const { registrationRepository } = await import("@/modules/event-registrations/registration.repository");
const { eventRepository } = await import("@/modules/events/event.repository");
const { registrationService } = await import("@/modules/event-registrations/registration.service");

describe("registrationService.register (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects registration for a non-published event", async () => {
    vi.mocked(eventRepository.findById).mockResolvedValueOnce({ status: "draft" } as never);

    await expect(registrationService.register("event-1", "user-1")).rejects.toThrow(/not found or not open/i);
  });

  it("rejects a duplicate active registration", async () => {
    vi.mocked(eventRepository.findById).mockResolvedValueOnce({
      status: "published",
      capacity: null,
      registeredCount: 0,
    } as never);
    vi.mocked(registrationRepository.findByEventAndUser).mockResolvedValueOnce({ status: "registered" } as never);

    await expect(registrationService.register("event-1", "user-1")).rejects.toThrow(/already registered/i);
  });

  it("waitlists a registrant when the event is at capacity", async () => {
    vi.mocked(eventRepository.findById).mockResolvedValueOnce({
      status: "published",
      capacity: 10,
      registeredCount: 10,
    } as never);
    vi.mocked(registrationRepository.findByEventAndUser).mockResolvedValueOnce(null);
    vi.mocked(registrationRepository.create).mockResolvedValueOnce({ status: "waitlisted" } as never);

    const result = await registrationService.register("event-1", "user-1");

    expect(result).toEqual({ status: "waitlisted" });
    expect(eventRepository.incrementWaitlistCount).toHaveBeenCalledWith("event-1", 1);
    expect(eventRepository.incrementRegisteredCount).not.toHaveBeenCalled();
  });

  it("registers directly when capacity is available", async () => {
    vi.mocked(eventRepository.findById).mockResolvedValueOnce({
      status: "published",
      capacity: 10,
      registeredCount: 5,
    } as never);
    vi.mocked(registrationRepository.findByEventAndUser).mockResolvedValueOnce(null);
    vi.mocked(registrationRepository.create).mockResolvedValueOnce({ status: "registered" } as never);

    const result = await registrationService.register("event-1", "user-1");

    expect(result).toEqual({ status: "registered" });
    expect(eventRepository.incrementRegisteredCount).toHaveBeenCalledWith("event-1", 1);
  });
});

describe("registrationService.cancel (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("promotes the oldest waitlisted registrant when a registered spot opens up", async () => {
    vi.mocked(registrationRepository.findByEventAndUser).mockResolvedValueOnce({
      _id: "reg-1",
      status: "registered",
    } as never);
    vi.mocked(registrationRepository.findOldestWaitlisted).mockResolvedValueOnce({
      _id: "reg-2",
      userId: "user-2",
    } as never);

    await registrationService.cancel("event-1", "user-1");

    expect(eventRepository.incrementRegisteredCount).toHaveBeenNthCalledWith(1, "event-1", -1);
    expect(registrationRepository.reactivate).toHaveBeenCalledWith("reg-2", "registered");
    expect(eventRepository.incrementRegisteredCount).toHaveBeenNthCalledWith(2, "event-1", 1);
  });

  it("does not attempt promotion when cancelling a waitlisted (not registered) entry", async () => {
    vi.mocked(registrationRepository.findByEventAndUser).mockResolvedValueOnce({
      _id: "reg-1",
      status: "waitlisted",
    } as never);

    await registrationService.cancel("event-1", "user-1");

    expect(registrationRepository.findOldestWaitlisted).not.toHaveBeenCalled();
    expect(eventRepository.incrementWaitlistCount).toHaveBeenCalledWith("event-1", -1);
  });
});
