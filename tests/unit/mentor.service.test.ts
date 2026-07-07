import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/modules/mentors/mentor.repository", () => ({
  mentorRepository: {
    findProfileByUserId: vi.fn(),
    incrementPoints: vi.fn(),
    recordReview: vi.fn(),
  },
  mentorSessionRepository: {
    create: vi.fn(),
    findById: vi.fn(),
    updateStatus: vi.fn(),
    complete: vi.fn(),
    submitReview: vi.fn(),
  },
  mentorPointsRepository: {
    record: vi.fn(),
  },
}));

const { mentorRepository, mentorSessionRepository, mentorPointsRepository } = await import(
  "@/modules/mentors/mentor.repository"
);
const { mentorService } = await import("@/modules/mentors/mentor.service");

describe("mentorService session workflow (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects requesting a session with a mentor not accepting sessions", async () => {
    vi.mocked(mentorRepository.findProfileByUserId).mockResolvedValueOnce({ isAcceptingSessions: false } as never);

    await expect(
      mentorService.requestSession("student-1", {
        mentorId: "mentor-1",
        scheduledAt: new Date(),
        durationMinutes: 30,
        topic: "Resume review",
      })
    ).rejects.toThrow(/not currently accepting/i);
  });

  it("rejects confirming a session the mentor doesn't own", async () => {
    vi.mocked(mentorSessionRepository.findById).mockResolvedValueOnce({ mentorId: "other-mentor", status: "requested" } as never);

    await expect(mentorService.confirmSession("session-1", "mentor-1")).rejects.toThrow(/do not have access/i);
  });

  it("rejects completing a session that has not been confirmed yet", async () => {
    vi.mocked(mentorSessionRepository.findById).mockResolvedValueOnce({ mentorId: "mentor-1", status: "requested" } as never);

    await expect(mentorService.completeSession("session-1", "mentor-1")).rejects.toThrow(/cannot complete/i);
  });

  it("awards points and records the ledger entry when a confirmed session completes", async () => {
    vi.mocked(mentorSessionRepository.findById).mockResolvedValueOnce({ mentorId: "mentor-1", status: "confirmed" } as never);
    vi.mocked(mentorSessionRepository.complete).mockResolvedValueOnce({ status: "completed" } as never);

    const result = await mentorService.completeSession("session-1", "mentor-1");

    expect(result).toEqual({ status: "completed" });
    expect(mentorRepository.incrementPoints).toHaveBeenCalledWith("mentor-1", 10);
    expect(mentorPointsRepository.record).toHaveBeenCalledWith("mentor-1", "session-1", 10, "Session completed");
  });

  it("rejects reviewing a session that is not yet completed", async () => {
    vi.mocked(mentorSessionRepository.findById).mockResolvedValueOnce({ studentId: "student-1", status: "confirmed", rating: null } as never);

    await expect(
      mentorService.submitReview("session-1", "student-1", { rating: 5 })
    ).rejects.toThrow(/only completed sessions/i);
  });

  it("rejects a duplicate review", async () => {
    vi.mocked(mentorSessionRepository.findById).mockResolvedValueOnce({ studentId: "student-1", status: "completed", rating: 4 } as never);

    await expect(
      mentorService.submitReview("session-1", "student-1", { rating: 5 })
    ).rejects.toThrow(/already been reviewed/i);
  });

  it("submits a valid review and updates the mentor's average rating", async () => {
    vi.mocked(mentorSessionRepository.findById).mockResolvedValueOnce({
      studentId: "student-1",
      mentorId: "mentor-1",
      status: "completed",
      rating: null,
    } as never);
    vi.mocked(mentorSessionRepository.submitReview).mockResolvedValueOnce({ rating: 5 } as never);

    const result = await mentorService.submitReview("session-1", "student-1", { rating: 5, review: "Great session" });

    expect(result).toEqual({ rating: 5 });
    expect(mentorRepository.recordReview).toHaveBeenCalledWith("mentor-1", 5);
  });
});
