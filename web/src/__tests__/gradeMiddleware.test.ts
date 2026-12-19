import { describe, expect, it } from "vitest";
import {
  evaluateOfflineFallback,
  isValidApiKey,
  parseGradingJson,
} from "../../server/gradeMiddleware";
import {
  buildChatCompletionsEndpoint,
  extractProviderErrorMessage,
} from "../../api/_lib/gradingCore";

describe("gradeMiddleware helpers", () => {
  it("parses fenced JSON responses from LLM cleanly", () => {
    const raw = `\`\`\`json
    {
      "passed": true,
      "score": 92.4,
      "summary": "结构清晰，包含完整角色设定与防幻觉约束。",
      "strengths": ["角色设定清晰", "输出格式明确"],
      "improvements": ["可补充 1 组 Few-Shot 示例"]
    }
    \`\`\``;
    const parsed = parseGradingJson(raw);
    expect(parsed.passed).toBe(true);
    expect(parsed.score).toBe(92);
    expect(parsed.strengths).toHaveLength(2);
    expect(parsed.improvements).toHaveLength(1);
  });

  it("rejects empty or placeholder API keys", () => {
    expect(isValidApiKey("")).toBe(false);
    expect(isValidApiKey("your_api_key_here")).toBe(false);
    expect(isValidApiKey("sk-real-12345678")).toBe(true);
  });

  it("evaluates offline fallback safely when API key is missing", () => {
    const res = evaluateOfflineFallback({
      courseId: "04-prompt-engineering-fundamentals",
      questionId: "04-q3",
      questionType: "text",
      prompt: "设计角色 Prompt",
      rubric: ["角色设定", "格式约束", "示例"],
      keywords: ["角色", "格式", "示例", "禁止"],
      referenceAnswer: "参考答案",
      userAnswer: "我是助教角色，请按固定格式回答，给出示例，禁止编造内容。",
    });
    expect(res.mode).toBe("offline");
    expect(res.passed).toBe(true);
    expect(res.score).toBeGreaterThanOrEqual(60);
  });

  it("returns English feedback in offline mode when language is en", () => {
    const res = evaluateOfflineFallback({
      courseId: "04-prompt-engineering-fundamentals",
      questionId: "04-q3",
      questionType: "text",
      language: "en",
      prompt: "Design role prompt",
      rubric: ["Role", "Format"],
      keywords: ["role", "format", "example", "constraint"],
      referenceAnswer: "Ref",
      userAnswer: "Define role, format, example, and constraint clearly to avoid hallucinations.",
    });
    expect(res.mode).toBe("offline");
    expect(res.passed).toBe(true);
    expect(res.summary).toContain("Offline");
  });

  it("normalizes chat completions endpoints without doubling suffix", () => {
    expect(buildChatCompletionsEndpoint("https://api.openai.com/v1/")).toBe(
      "https://api.openai.com/v1/chat/completions"
    );
    expect(
      buildChatCompletionsEndpoint("https://api.openai.com/v1/chat/completions/")
    ).toBe("https://api.openai.com/v1/chat/completions");
  });

  it("extracts and redacts provider error messages cleanly", () => {
    const raw = JSON.stringify({
      error: {
        message:
          "Unsupported value: 'temperature' does not support 0.2. Key sk-secret123456",
      },
    });
    const detail = extractProviderErrorMessage(raw);
    expect(detail).toContain("temperature");
    expect(detail).toContain("sk-***");
    expect(detail).not.toContain("sk-secret123456");
  });
});
