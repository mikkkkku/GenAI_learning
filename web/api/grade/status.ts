import type { IncomingMessage, ServerResponse } from "node:http";
import { isValidApiKey } from "../../server/gradingCore";

interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (body: unknown) => void;
}

export default function handler(_req: IncomingMessage, res: VercelResponse) {
  const configured = isValidApiKey(process.env.AI_API_KEY ?? "");
  const body = {
    configured,
    mode: configured ? "ai" : "offline",
  };
  if (typeof res.status === "function" && typeof res.json === "function") {
    res.status(200).json?.(body);
    return;
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}
