import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/config/env", () => ({
  env: {
    DEFAULT_AI_PROVIDER: "openai",
    OPENAI_API_KEY: undefined,
    ANTHROPIC_API_KEY: "test-anthropic-key",
    GEMINI_API_KEY: undefined,
    GROQ_API_KEY: undefined,
  },
}));

vi.mock("@/ai/providers/anthropic.provider", () => ({
  AnthropicProvider: vi.fn().mockImplementation(() => ({
    name: "anthropic",
    complete: vi.fn().mockResolvedValue({ content: '{"ok":true}', provider: "anthropic", model: "test-model" }),
  })),
}));

describe("aiRouter (unit, providers mocked)", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("throws AI_PROVIDER_NOT_CONFIGURED when the default provider has no API key", async () => {
    const { aiRouter } = await import("@/ai/router/ai-provider.router");

    await expect(
      aiRouter.complete({ messages: [{ role: "user", content: "hi" }] })
    ).rejects.toThrow(/not configured/i);
  });

  it("routes to an explicitly overridden provider even when it's not the platform default", async () => {
    const { aiRouter } = await import("@/ai/router/ai-provider.router");

    const result = await aiRouter.complete({ messages: [{ role: "user", content: "hi" }] }, "anthropic");
    expect(result.provider).toBe("anthropic");
    expect(result.content).toBe('{"ok":true}');
  });

  it("reports the configured default provider name", async () => {
    const { aiRouter } = await import("@/ai/router/ai-provider.router");
    expect(aiRouter.getActiveProviderName()).toBe("openai");
  });
});
