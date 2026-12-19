export interface CustomAiConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export interface GradeRequestPayload {
  courseId: string;
  questionId: string;
  questionType: "text" | "code";
  language?: "zh" | "en";
  prompt: string;
  rubric: string[];
  keywords: string[];
  referenceAnswer: string;
  userAnswer: string;
  customConfig?: CustomAiConfig;
}

export interface GradeResponsePayload {
  mode: "ai" | "offline";
  passed: boolean;
  score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  errorHint?: string;
}

export function isValidApiKey(apiKey: string): boolean {
  if (!apiKey) return false;
  const trimmed = apiKey.trim();
  const lower = trimmed.toLowerCase();
  if (
    lower === "your_api_key_here" ||
    lower === "sk-xxx" ||
    lower.includes("replace_me")
  ) {
    return false;
  }
  return trimmed.length >= 6;
}

export function parseGradingJson(
  rawText: string,
  language: "zh" | "en" = "zh"
): {
  passed: boolean;
  score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
} {
  const isEn = language === "en";
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;
  const rawScore = Number(parsed.score);
  const score = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : 70;
  const passed =
    typeof parsed.passed === "boolean" ? parsed.passed : score >= 60;
  const summary =
    typeof parsed.summary === "string" && parsed.summary.trim()
      ? parsed.summary.trim()
      : isEn
        ? passed
          ? "Your answer covers the core rubric clearly."
          : "Some key steps or constraints are missing; consider refining your answer."
        : passed
          ? "答案切合核心考察点，结构清晰。"
          : "答案仍缺少部分关键步骤或约束，建议结合要点继续完善。";

  const strengths = Array.isArray(parsed.strengths)
    ? parsed.strengths.filter(
        (s): s is string => typeof s === "string" && s.trim().length > 0
      )
    : [];
  const improvements = Array.isArray(parsed.improvements)
    ? parsed.improvements.filter(
        (s): s is string => typeof s === "string" && s.trim().length > 0
      )
    : [];

  return {
    passed,
    score,
    summary,
    strengths:
      strengths.length > 0
        ? strengths
        : [
            isEn
              ? "Good alignment with the prompt and structure."
              : "思路贴近题目场景，已具备基本作答框架。",
          ],
    improvements:
      improvements.length > 0
        ? improvements
        : passed
          ? [
              isEn
                ? "Compare edge cases and phrasing against the reference answer."
                : "可对照参考答案检查边界条件与细节表达。",
            ]
          : [
              isEn
                ? "Add the missing mechanisms or parameters listed in the rubric."
                : "建议补充评分要点中提到的关键机制或参数。",
            ],
  };
}

export function evaluateOfflineFallback(
  payload: GradeRequestPayload,
  errorHint?: string
): GradeResponsePayload {
  const isEn = payload.language === "en";
  const answer = (payload.userAnswer || "").trim();
  const lowerAnswer = answer.toLowerCase();
  const keywords = payload.keywords || [];
  const matched = keywords.filter((kw) =>
    lowerAnswer.includes(kw.toLowerCase())
  );
  const missing = keywords.filter(
    (kw) => !lowerAnswer.includes(kw.toLowerCase())
  );

  if (answer.length < 10) {
    return {
      mode: "offline",
      passed: false,
      score: 20,
      summary: isEn
        ? "Your response is too brief to cover the core rubric. Please elaborate with key steps or code."
        : "当前作答内容过短，暂未覆盖核心知识点，请补充完整思路或代码后再试。",
      strengths: [
        isEn
          ? "Started structuring an initial response."
          : "已开始作答并尝试组织思路。",
      ],
      improvements: [
        isEn
          ? "Include core mechanisms, parameters, or implementation steps."
          : "建议至少写明核心步骤、关键参数或实现逻辑。",
        ...(payload.rubric.length > 0
          ? [
              isEn
                ? `Check rubric points: ${payload.rubric.join("; ")}`
                : `核对评分要点：${payload.rubric.join("；")}`,
            ]
          : []),
      ],
      errorHint,
    };
  }

  const ratio = keywords.length > 0 ? matched.length / keywords.length : 0.6;
  const lengthBonus = Math.min(20, Math.floor(answer.length / 25) * 4);
  const score = Math.max(
    35,
    Math.min(92, Math.round(35 + ratio * 45 + lengthBonus))
  );
  const passed = score >= 60;

  return {
    mode: "offline",
    passed,
    score,
    summary: isEn
      ? passed
        ? "Offline keyword pre-check passed. Expand the reference answer below to compare details."
        : "Offline self-check mode detected some concepts; add missing points and compare with the reference."
      : passed
        ? "本地离线规则预检通过，建议展开下方参考答案核对表达细节。"
        : "当前处于离线自评模式，已识别部分要点，建议补充遗漏概念后核对参考答案。",
    strengths:
      matched.length > 0
        ? [
            isEn
              ? `Matched key concepts: ${matched.slice(0, 5).join(", ")}`
              : `命中关键概念/标识：${matched.slice(0, 5).join("、")}`,
          ]
        : [
            isEn
              ? "Provided a structured answer with reasonable context."
              : "作答具备一定篇幅与上下文描述。",
          ],
    improvements:
      missing.length > 0
        ? [
            isEn
              ? `Consider adding: ${missing.slice(0, 4).join(", ")}`
              : `可进一步补充以下要点：${missing.slice(0, 4).join("、")}`,
          ]
        : [
            isEn
              ? "Compare edge cases and structure against the reference answer."
              : "建议对比参考答案，确认边界情况与结构完整性。",
          ],
    errorHint,
  };
}

export function buildChatCompletionsEndpoint(baseUrl: string): string {
  const cleaned = baseUrl.trim().replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(cleaned)) {
    return cleaned;
  }
  return `${cleaned}/chat/completions`;
}

export function extractProviderErrorMessage(rawText: string): string {
  let message = "";
  try {
    const parsed = JSON.parse(rawText) as {
      error?: { message?: unknown } | string;
      message?: unknown;
    };
    if (
      parsed.error &&
      typeof parsed.error === "object" &&
      typeof parsed.error.message === "string"
    ) {
      message = parsed.error.message;
    } else if (typeof parsed.error === "string") {
      message = parsed.error;
    } else if (typeof parsed.message === "string") {
      message = parsed.message;
    }
  } catch {
    message = rawText;
  }
  const normalized = message
    .replace(/\s+/g, " ")
    .replace(/sk-[A-Za-z0-9_-]+/g, "sk-***")
    .trim();
  if (normalized.length > 180) {
    return `${normalized.slice(0, 177)}...`;
  }
  return normalized;
}

export async function gradeWithConfig(
  payload: GradeRequestPayload,
  serverConfig: { apiKey: string; baseUrl: string; model: string }
): Promise<GradeResponsePayload> {
  const customKey = (payload.customConfig?.apiKey ?? "").trim();
  const useCustom = isValidApiKey(customKey);

  const apiKey = useCustom ? customKey : serverConfig.apiKey.trim();
  const baseUrl = (
    (useCustom ? payload.customConfig?.baseUrl : "") ||
    serverConfig.baseUrl ||
    "https://api.openai.com/v1"
  ).trim();
  const model = (
    (useCustom ? payload.customConfig?.model : "") ||
    serverConfig.model ||
    "gpt-4o-mini"
  ).trim();

  if (!isValidApiKey(apiKey)) {
    return evaluateOfflineFallback(payload);
  }

  const isEn = payload.language === "en";
  const endpoint = buildChatCompletionsEndpoint(baseUrl);
  const systemPrompt = isEn
    ? [
        "You are a rigorous, constructive Generative AI teaching assistant grading a student's submission.",
        "Evaluate strictly against the prompt, rubric, and reference answer for accuracy, completeness, and clarity.",
        "For code or prompt-engineering tasks, reward equivalent valid implementations rather than nitpicking variable names.",
        "Return ONLY valid JSON with no extra prose or markdown commentary in this exact schema:",
        '{ "passed": boolean, "score": number(0-100), "summary": "One concise sentence in English", "strengths": ["Strength 1", "Strength 2"], "improvements": ["Suggestion 1"] }',
      ].join("\n")
    : [
        "你是一位严谨、温和的生成式 AI 课程助教，负责批改学生的练习题作答。",
        "请严格依据题目要求、评分要点（rubric）与参考答案，判断学生作答是否准确、完整、可执行。",
        "对于代码题或 Prompt 编写题，只要逻辑等价且满足核心约束，应给予肯定与合理高分，不要死扣变量名。",
        "请仅输出合法的 JSON 对象，不要包含额外解释或 Markdown 废话，格式如下：",
        '{ "passed": boolean, "score": number(0-100), "summary": "一句中文总评", "strengths": ["亮点1", "亮点2"], "improvements": ["改进建议1"] }',
      ].join("\n");

  const userPrompt = isEn
    ? [
        `[Type] ${payload.questionType === "code" ? "Code Writing" : "Short Answer / Prompt"}`,
        `[Prompt] ${payload.prompt}`,
        `[Rubric]\n${payload.rubric.map((r, i) => `${i + 1}. ${r}`).join("\n")}`,
        `[Reference Answer]\n${payload.referenceAnswer}`,
        `[Student Submission]\n${payload.userAnswer}`,
      ].join("\n\n")
    : [
        `【题型】${payload.questionType === "code" ? "代码编写题" : "简答 / Prompt 编写题"}`,
        `【题目】${payload.prompt}`,
        `【评分要点】\n${payload.rubric.map((r, i) => `${i + 1}. ${r}`).join("\n")}`,
        `【参考答案】\n${payload.referenceAnswer}`,
        `【学生作答】\n${payload.userAnswer}`,
      ].join("\n\n");

  try {
    const messages = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ];
    const skipTemp =
      /^(o1|o3|o4|gpt-5)/i.test(model) || /reasoner/i.test(model);

    const requestBody: Record<string, unknown> = {
      model,
      messages,
    };
    if (!skipTemp) {
      requestBody.temperature = 0.2;
    }

    let response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const firstErrRaw = await response.text().catch(() => "");
      if (
        response.status === 400 &&
        !skipTemp &&
        /temperature/i.test(firstErrRaw)
      ) {
        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ model, messages }),
        });
      } else {
        const detail = extractProviderErrorMessage(firstErrRaw);
        return evaluateOfflineFallback(
          payload,
          isEn
            ? `Model API returned status ${response.status}${detail ? ` (${detail})` : ""}; switched to offline self-check.`
            : `外部判题接口返回状态 ${response.status}${detail ? `（${detail}）` : ""}，已自动切换为离线自评兜底。`
        );
      }
    }

    if (!response.ok) {
      const retryErrRaw = await response.text().catch(() => "");
      const detail = extractProviderErrorMessage(retryErrRaw);
      return evaluateOfflineFallback(
        payload,
        isEn
          ? `Model API returned status ${response.status}${detail ? ` (${detail})` : ""}; switched to offline self-check.`
          : `外部判题接口返回状态 ${response.status}${detail ? `（${detail}）` : ""}，已自动切换为离线自评兜底。`
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return evaluateOfflineFallback(
        payload,
        isEn
          ? "Model returned empty content; switched to offline self-check."
          : "模型返回内容为空，已自动切换为离线自评兜底。"
      );
    }

    const parsed = parseGradingJson(content, payload.language ?? "zh");
    return {
      mode: "ai",
      ...parsed,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    return evaluateOfflineFallback(
      payload,
      isEn
        ? `Failed to reach model API (${msg}); switched to offline self-check.`
        : `连接外部模型接口失败（${msg}），已自动切换为离线自评兜底。`
    );
  }
}
