import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/modules/auth/auth.service", () => ({
  authService: {
    adminListUsers: vi.fn(),
    adminGetUserById: vi.fn(),
    adminApproveUser: vi.fn(),
    adminSetUserStatus: vi.fn(),
    adminUpdateUserRole: vi.fn(),
    adminGetUserStats: vi.fn(),
  },
}));

vi.mock("@/modules/internships/internship.repository", () => ({
  internshipRepository: {
    findById: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

vi.mock("@/modules/community/community.service", () => ({
  communityService: {
    moderatePost: vi.fn(),
  },
}));

vi.mock("@/modules/admin/admin.repository", () => ({
  auditLogRepository: {
    record: vi.fn(),
  },
  platformStatsRepository: {
    getUserCounts: vi.fn(),
    getInternshipCounts: vi.fn(),
    getEventCounts: vi.fn(),
    getCommunityPostCounts: vi.fn(),
  },
}));

const { authService } = await import("@/modules/auth/auth.service");
const { internshipRepository } = await import("@/modules/internships/internship.repository");
const { communityService } = await import("@/modules/community/community.service");
const { auditLogRepository } = await import("@/modules/admin/admin.repository");
const { adminService } = await import("@/modules/admin/admin.service");

describe("adminService.bulkUserAction (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps 'approve' action to setting status active for every user, tolerating individual failures", async () => {
    vi.mocked(authService.adminSetUserStatus)
      .mockResolvedValueOnce({} as never)
      .mockRejectedValueOnce(new Error("not found"));

    const result = await adminService.bulkUserAction("admin-1", {
      userIds: ["user-1", "user-2"],
      action: "approve",
    });

    expect(authService.adminSetUserStatus).toHaveBeenNthCalledWith(1, "user-1", "active");
    expect(authService.adminSetUserStatus).toHaveBeenNthCalledWith(2, "user-2", "active");
    expect(result).toEqual({ succeeded: 1, failed: 1, total: 2 });
    expect(auditLogRepository.record).toHaveBeenCalledWith(
      "admin-1",
      "user.bulk_approve",
      "User",
      null,
      { userIds: ["user-1", "user-2"] },
      null
    );
  });

  it("maps 'ban' action to setting status banned", async () => {
    vi.mocked(authService.adminSetUserStatus).mockResolvedValueOnce({} as never);

    await adminService.bulkUserAction("admin-1", { userIds: ["user-1"], action: "ban" });

    expect(authService.adminSetUserStatus).toHaveBeenCalledWith("user-1", "banned");
  });
});

describe("adminService.moderateInternship (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when the internship does not exist", async () => {
    vi.mocked(internshipRepository.findById).mockResolvedValueOnce(null);

    await expect(adminService.moderateInternship("admin-1", "internship-1", "closed")).rejects.toThrow(/not found/i);
    expect(internshipRepository.updateStatus).not.toHaveBeenCalled();
  });

  it("updates status and logs the moderation action", async () => {
    vi.mocked(internshipRepository.findById).mockResolvedValueOnce({ _id: "internship-1" } as never);
    vi.mocked(internshipRepository.updateStatus).mockResolvedValueOnce({ status: "closed" } as never);

    const result = await adminService.moderateInternship("admin-1", "internship-1", "closed");

    expect(result).toEqual({ status: "closed" });
    expect(auditLogRepository.record).toHaveBeenCalledWith(
      "admin-1",
      "internship.moderated.closed",
      "Internship",
      "internship-1",
      {},
      null
    );
  });
});

describe("adminService.moderateCommunityPost (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to the existing communityService.moderatePost rather than duplicating logic", async () => {
    vi.mocked(communityService.moderatePost).mockResolvedValueOnce({ status: "removed" } as never);

    const result = await adminService.moderateCommunityPost("admin-1", "post-1", {
      status: "removed",
      reason: "Spam",
    });

    expect(result).toEqual({ status: "removed" });
    expect(communityService.moderatePost).toHaveBeenCalledWith("post-1", "admin-1", {
      status: "removed",
      reason: "Spam",
    });
  });
});
