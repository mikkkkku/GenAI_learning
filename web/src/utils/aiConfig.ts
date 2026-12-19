export const BYOK_STORAGE_KEY = "genai_academy_byok_v1";

export interface LocalAiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ProviderPreset {
  id: string;
  label: string;
  baseUrl: string;
  model: string;
}

export const AI_PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  },
  {
    id: "qwen",
    label: "通义千问 / Qwen",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
  },
  {
    id: "siliconflow",
    label: "SiliconFlow",
    baseUrl: "https://api.siliconflow.cn/v1",
    model: "Qwen/Qwen2.5-7B-Instruct",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini",
  },
];

export const DEFAULT_LOCAL_AI_CONFIG: LocalAiConfig = {
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
  model: "gpt-4o-mini",
};

export function loadLocalAiConfig(): LocalAiConfig {
  if (typeof window === "undefined") return { ...DEFAULT_LOCAL_AI_CONFIG };
  try {
    const raw = window.localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LOCAL_AI_CONFIG };
    const parsed = JSON.parse(raw) as Partial<LocalAiConfig>;
    return {
      baseUrl: (parsed.baseUrl ?? DEFAULT_LOCAL_AI_CONFIG.baseUrl).trim(),
      apiKey: (parsed.apiKey ?? "").trim(),
      model: (parsed.model ?? DEFAULT_LOCAL_AI_CONFIG.model).trim(),
    };
  } catch {
    return { ...DEFAULT_LOCAL_AI_CONFIG };
  }
}

export function saveLocalAiConfig(config: LocalAiConfig): void {
  if (typeof window === "undefined") return;
  try {
    const normalized: LocalAiConfig = {
      baseUrl: config.baseUrl.trim() || DEFAULT_LOCAL_AI_CONFIG.baseUrl,
      apiKey: config.apiKey.trim(),
      model: config.model.trim() || DEFAULT_LOCAL_AI_CONFIG.model,
    };
    if (!normalized.apiKey) {
      window.localStorage.removeItem(BYOK_STORAGE_KEY);
    } else {
      window.localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(normalized));
    }
    window.dispatchEvent(new Event("genai-byok-updated"));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalAiConfig(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(BYOK_STORAGE_KEY);
    window.dispatchEvent(new Event("genai-byok-updated"));
  } catch {
    // Ignore storage errors
  }
}

export function hasLocalAiKey(config?: LocalAiConfig): boolean {
  const c = config ?? loadLocalAiConfig();
  return c.apiKey.trim().length >= 6;
}
