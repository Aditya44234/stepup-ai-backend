import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/ai/router/ai-provider.router", () => ({
  aiRouter: {
    complete: vi.fn(),
  },
}));

const { aiRouter } = await import("@/ai/router/ai-provider.router");
const { resumeAnalyzerService } = await import("@/ai/services/resume-analyzer.service");

describe("resumeAnalyzerService.analyze (unit, provider mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("parses a well-formed JSON completion into a validated result", async () => {
    vi.mocked(aiRouter.complete).mockResolvedValueOnce({
      content: JSON.stringify({
        score: 82,
        strengths: ["Strong project section", "Clear formatting"],
        weaknesses: ["No quantified impact"],
        suggestions: ["Add metrics to bullet points"],
      }),
      provider: "openai",
      model: "gpt-4o-mini",
    });

    const result = await resumeAnalyzerService.analyze("Some resume text that is long enough.", "Frontend Intern");

    expect(result.score).toBe(82);
    expect(result.strengths).toHaveLength(2);
    expect(result.provider).toBe("openai");
  });

  it("strips markdown code fences before parsing", async () => {
    vi.mocked(aiRouter.complete).mockResolvedValueOnce({
      content: '```json\n{"score":70,"strengths":["a"],"weaknesses":["b"],"suggestions":["c"]}\n```',
      provider: "anthropic",
      model: "claude-3-5-sonnet-20241022",
    });

    const result = await resumeAnalyzerService.analyze("Some resume text that is long enough.", undefined);
    expect(result.score).toBe(70);
  });

  it("throws AI_RESPONSE_INVALID_SHAPE when the provider omits required fields", async () => {
    vi.mocked(aiRouter.complete).mockResolvedValueOnce({
      content: JSON.stringify({ score: 90 }),
      provider: "openai",
      model: "gpt-4o-mini",
    });

    await expect(
      resumeAnalyzerService.analyze("Some resume text that is long enough.", undefined)
    ).rejects.toThrow(/unexpected shape/i);
  });

  it("throws AI_RESPONSE_UNPARSEABLE when the provider returns non-JSON content", async () => {
    vi.mocked(aiRouter.complete).mockResolvedValueOnce({
      content: "Sorry, I can't help with that.",
      provider: "openai",
      model: "gpt-4o-mini",
    });

    await expect(
      resumeAnalyzerService.analyze("Some resume text that is long enough.", undefined)
    ).rejects.toThrow(/could not be parsed/i);
  });
});
