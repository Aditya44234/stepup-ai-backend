import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/modules/community/community.repository", () => ({
  postRepository: {
    findById: vi.fn(),
    incrementLikeCount: vi.fn(),
    incrementBookmarkCount: vi.fn(),
  },
  commentRepository: {
    findById: vi.fn(),
    incrementLikeCount: vi.fn(),
  },
  likeRepository: {
    find: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
  },
  bookmarkRepository: {
    find: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
  },
}));

const { postRepository, likeRepository, bookmarkRepository } = await import("@/modules/community/community.repository");
const { communityService } = await import("@/modules/community/community.service");

describe("communityService.toggleLike (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("likes a post that has not been liked yet", async () => {
    vi.mocked(likeRepository.find).mockResolvedValueOnce(null);
    vi.mocked(postRepository.findById).mockResolvedValueOnce({ authorId: "author-1" } as never);

    const result = await communityService.toggleLike("user-1", "post", "post-1");

    expect(result).toEqual({ liked: true });
    expect(likeRepository.create).toHaveBeenCalledWith("user-1", "post", "post-1");
    expect(postRepository.incrementLikeCount).toHaveBeenCalledWith("post-1", 1);
  });

  it("unlikes a post that was already liked (toggle off)", async () => {
    vi.mocked(likeRepository.find).mockResolvedValueOnce({ _id: "like-1" } as never);

    const result = await communityService.toggleLike("user-1", "post", "post-1");

    expect(result).toEqual({ liked: false });
    expect(likeRepository.remove).toHaveBeenCalledWith("user-1", "post", "post-1");
    expect(postRepository.incrementLikeCount).toHaveBeenCalledWith("post-1", -1);
    expect(likeRepository.create).not.toHaveBeenCalled();
  });
});

describe("communityService.toggleBookmark (unit, mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects bookmarking a removed post", async () => {
    vi.mocked(postRepository.findById).mockResolvedValueOnce({ status: "removed" } as never);

    await expect(communityService.toggleBookmark("user-1", "post-1")).rejects.toThrow(/not found/i);
    expect(bookmarkRepository.find).not.toHaveBeenCalled();
  });

  it("bookmarks a visible post that has not been bookmarked yet", async () => {
    vi.mocked(postRepository.findById).mockResolvedValueOnce({ status: "published" } as never);
    vi.mocked(bookmarkRepository.find).mockResolvedValueOnce(null);

    const result = await communityService.toggleBookmark("user-1", "post-1");

    expect(result).toEqual({ bookmarked: true });
    expect(postRepository.incrementBookmarkCount).toHaveBeenCalledWith("post-1", 1);
  });
});
