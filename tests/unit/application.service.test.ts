import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/modules/applications/application.repository", () => ({
  applicationRepository: {
    create: vi.fn(),
    findExisting: vi.fn(),
    findById: vi.fn(),
    findByStudent: vi.fn(),
    findByInternship: vi.fn(),
    findByRecruiter: vi.fn(),
    updateStatus: vi.fn(),
    countByInternship: vi.fn(),
    countByStudent: vi.fn(),
    countByRecruiter: vi.fn(),
  },
}));

vi.mock("@/modules/internships/internship.repository", () => ({
  internshipRepository: {
    findById: vi.fn(),
    findByIdAndRecruiter: vi.fn(),
    incrementApplicationCount: vi.fn(),
    incrementViewCount: vi.fn(),
  },
}));

const { applicationRepository } = await import("@/modules/applications/application.repository");
const { internshipRepository } = await import("@/modules/internships/internship.repository");
const { applicationService } = await import("@/modules/applications/application.service");

describe("applicationService.apply (unit, repositories mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects applying with someone else's resume", async () => {
    await expect(
      applicationService.apply("student-1", "student-2", {
        internshipId: "507f1f77bcf86cd799439011",
        resumeId: "507f1f77bcf86cd799439012",
      })
    ).rejects.toThrow(/your own resume/i);

    expect(internshipRepository.findById).not.toHaveBeenCalled();
  });

  it("rejects applying to an internship that is not published", async () => {
    vi.mocked(internshipRepository.findById).mockResolvedValueOnce({
      _id: "internship-1",
      status: "draft",
      recruiterId: "recruiter-1",
      applicationDeadline: null,
    } as never);

    await expect(
      applicationService.apply("student-1", "student-1", {
        internshipId: "507f1f77bcf86cd799439011",
        resumeId: "507f1f77bcf86cd799439012",
      })
    ).rejects.toThrow(/not found or is no longer accepting/i);
  });

  it("rejects applying after the deadline has passed", async () => {
    vi.mocked(internshipRepository.findById).mockResolvedValueOnce({
      _id: "internship-1",
      status: "published",
      recruiterId: "recruiter-1",
      applicationDeadline: new Date(Date.now() - 86_400_000),
    } as never);

    await expect(
      applicationService.apply("student-1", "student-1", {
        internshipId: "507f1f77bcf86cd799439011",
        resumeId: "507f1f77bcf86cd799439012",
      })
    ).rejects.toThrow(/deadline/i);
  });

  it("rejects a duplicate application to the same internship", async () => {
    vi.mocked(internshipRepository.findById).mockResolvedValueOnce({
      _id: "internship-1",
      status: "published",
      recruiterId: "recruiter-1",
      applicationDeadline: null,
    } as never);
    vi.mocked(applicationRepository.findExisting).mockResolvedValueOnce({ _id: "existing-app" } as never);

    await expect(
      applicationService.apply("student-1", "student-1", {
        internshipId: "507f1f77bcf86cd799439011",
        resumeId: "507f1f77bcf86cd799439012",
      })
    ).rejects.toThrow(/already applied/i);
  });

  it("creates the application and increments the internship's application count on success", async () => {
    vi.mocked(internshipRepository.findById).mockResolvedValueOnce({
      _id: "internship-1",
      status: "published",
      recruiterId: "recruiter-1",
      applicationDeadline: null,
    } as never);
    vi.mocked(applicationRepository.findExisting).mockResolvedValueOnce(null);
    vi.mocked(applicationRepository.create).mockResolvedValueOnce({ _id: "new-app" } as never);

    const result = await applicationService.apply("student-1", "student-1", {
      internshipId: "507f1f77bcf86cd799439011",
      resumeId: "507f1f77bcf86cd799439012",
    });

    expect(result).toEqual({ _id: "new-app" });
    expect(internshipRepository.incrementApplicationCount).toHaveBeenCalledWith("507f1f77bcf86cd799439011", 1);
  });
});

describe("applicationService.withdraw (unit, repositories mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prevents withdrawing an application that already resulted in hire", async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValueOnce({
      _id: "app-1",
      studentId: "student-1",
      status: "hired",
      internshipId: "internship-1",
    } as never);

    await expect(applicationService.withdraw("app-1", "student-1")).rejects.toThrow(/cannot withdraw/i);
  });

  it("prevents a student from withdrawing someone else's application", async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValueOnce({
      _id: "app-1",
      studentId: "someone-else",
      status: "applied",
      internshipId: "internship-1",
    } as never);

    await expect(applicationService.withdraw("app-1", "student-1")).rejects.toThrow(/not found/i);
  });
});
