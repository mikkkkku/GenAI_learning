import type { IncomingMessage, ServerResponse } from "node:http";
import {
  gradeWithConfig,
  type GradeRequestPayload,
} from "./_lib/gradingCore.js";

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (body: unknown) => void;
}

async function parseBody(req: VercelRequest): Promise<GradeRequestPayload> {
  if (req.body && typeof req.body === "object") {
    return req.body as GradeRequestPayload;
  }
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body) as GradeRequestPayload;
  }
  const raw = await new Promise<string>((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1024 * 256) reject(new Error("Payload too large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
  return JSON.parse(raw) as GradeRequestPayload;
}

function sendJson(res: VercelResponse, code: number, body: unknown) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    res.status(code).json?.(body);
    return;
  }
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed" });
    return;
  }

  try {
    const payload = await parseBody(req);
    const result = await gradeWithConfig(payload, {
      apiKey: (process.env.AI_API_KEY ?? "").trim(),
      baseUrl: (process.env.AI_API_BASE_URL ?? "https://api.openai.com/v1").trim(),
      model: (process.env.AI_MODEL ?? "gpt-4o-mini").trim(),
    });
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : "Invalid request payload",
    });
  }
}
