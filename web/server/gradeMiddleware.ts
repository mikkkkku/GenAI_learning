import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import dotenv from "dotenv";
import type { Plugin } from "vite";
import {
  evaluateOfflineFallback,
  gradeWithConfig,
  isValidApiKey,
  parseGradingJson,
  type GradeRequestPayload,
  type GradeResponsePayload,
} from "../api/_lib/gradingCore.js";

export {
  evaluateOfflineFallback,
  isValidApiKey,
  parseGradingJson,
  type GradeRequestPayload,
  type GradeResponsePayload,
};

const ROOT_ENV_PATH = path.resolve(process.cwd(), "..", ".env");

export function readRootEnvConfig(): {
  apiKey: string;
  baseUrl: string;
  model: string;
} {
  let fileEnv: Record<string, string> = {};
  if (fs.existsSync(ROOT_ENV_PATH)) {
    try {
      const content = fs.readFileSync(ROOT_ENV_PATH, "utf-8");
      fileEnv = dotenv.parse(content);
    } catch {
      fileEnv = {};
    }
  }
  const apiKey = (fileEnv.AI_API_KEY ?? process.env.AI_API_KEY ?? "").trim();
  const baseUrl = (
    fileEnv.AI_API_BASE_URL ??
    process.env.AI_API_BASE_URL ??
    "https://api.openai.com/v1"
  ).trim();
  const model = (fileEnv.AI_MODEL ?? process.env.AI_MODEL ?? "gpt-4o-mini").trim();
  return { apiKey, baseUrl, model };
}

async function readJsonBody(req: IncomingMessage): Promise<string> {
  return await new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1024 * 256) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

export async function handleGradeRequest(
  payload: GradeRequestPayload
): Promise<GradeResponsePayload> {
  const serverConfig = readRootEnvConfig();
  return gradeWithConfig(payload, serverConfig);
}

export function aiGradingPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (
      handler: (
        req: IncomingMessage,
        res: ServerResponse,
        next: () => void
      ) => void
    ) => void;
  }) => {
    middlewares.use(async (req, res, next) => {
      const url = (req.url || "").split("?")[0];

      if (url === "/api/grade/status" && req.method === "GET") {
        const { apiKey } = readRootEnvConfig();
        const configured = isValidApiKey(apiKey);
        sendJson(res, 200, {
          configured,
          mode: configured ? "ai" : "offline",
        });
        return;
      }

      if (url === "/api/grade" && req.method === "POST") {
        try {
          const raw = await readJsonBody(req);
          const payload = JSON.parse(raw) as GradeRequestPayload;
          const result = await handleGradeRequest(payload);
          sendJson(res, 200, result);
        } catch (err) {
          sendJson(res, 400, {
            error: err instanceof Error ? err.message : "请求解析失败",
          });
        }
        return;
      }

      next();
    });
  };

  return {
    name: "genai-academy-grading-middleware",
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}
