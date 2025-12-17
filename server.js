import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const app = express();
app.use(express.json({ limit: "1mb" }));

const N8N_PROD_WEBHOOK_URL =
  process.env.N8N_PROD_WEBHOOK_URL || "https://test-ai.bca-plugin.com/webhook/ai-ops-chat";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- CORS manual (sin librerías) ---
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Request-Id");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// --- Logs para detectar doble request ---
app.use((req, _res, next) => {
  console.log("INCOMING:", req.method, req.path);
  next();
});

// --- Static UI ---
app.use(express.static(__dirname));

// Health
app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/chat", async (req, res) => {
  const requestId = crypto.randomUUID();

  try {
    const body = req.body ?? {};
    const message = String(body.message ?? "").trim();

    console.log(`[${requestId}] REQ BODY (first 300):`, JSON.stringify(body).slice(0, 300));

    if (!message) {
      return res.status(400).json({ error: "empty_message", reply: "Send a valid message." });
    }

    const upstream = await fetch(N8N_PROD_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Request-Id": requestId,
      },
      body: JSON.stringify(body),
      redirect: "manual",
    });

    const contentType = upstream.headers.get("content-type") || "";
    const text = await upstream.text();

    console.log(`[${requestId}] UPSTREAM STATUS:`, upstream.status);
    console.log(`[${requestId}] UPSTREAM CONTENT-TYPE:`, contentType);
    console.log(`[${requestId}] UPSTREAM BODY (first 300):`, (text || "").slice(0, 300));

    if (!text) {
      return res.status(502).json({
        error: "empty_upstream_body",
        reply:
          "(n8n returned an empty response) → Usually means: Respond to Webhook not reached OR Webhook Response Mode not set to Respond node OR some branch returns nothing.",
        upstream_status: upstream.status,
        request_id: requestId,
      });
    }

    if (contentType.includes("application/json")) {
      try {
        const data = JSON.parse(text);
        return res.status(upstream.ok ? 200 : upstream.status).json(data);
      } catch {
        return res.status(502).json({
          error: "invalid_json_from_n8n",
          reply: "n8n said JSON but returned invalid JSON.",
          upstream_status: upstream.status,
          upstream_content_type: contentType,
          upstream_body_first_300: text.slice(0, 300),
          request_id: requestId,
        });
      }
    }

    return res.status(upstream.ok ? 200 : upstream.status).json({
      error: "non_json_upstream_response",
      reply: "(n8n did not return JSON)",
      upstream_status: upstream.status,
      upstream_content_type: contentType,
      upstream_body_first_300: text.slice(0, 300),
      request_id: requestId,
    });
  } catch (err) {
    console.error(`[${requestId}] proxy_failed:`, err);
    return res.status(500).json({ error: "proxy_failed", details: String(err), request_id: requestId });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`UI + Proxy running at http://localhost:${PORT}`));
