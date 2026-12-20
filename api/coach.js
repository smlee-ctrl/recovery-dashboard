// Myo coach: physical recovery plus user-reported sport psychology context.
// Never diagnoses mental health conditions or replaces professional care.
import Anthropic from "@anthropic-ai/sdk";
import { signedInUser, rateLimit, sameOrigin, securityHeaders } from "./_guard.js";

const MUSCLES = ["chest", "shoulders", "traps", "upperback", "lats", "lowerback", "biceps", "triceps", "forearms", "abdominals", "obliques", "hipflexors", "glutes", "abductors", "adductors", "quads", "hamstrings", "calves"];
const CNS = ["focus", "memory", "stress", "clock", "auto", "motor"];

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["reply", "findings", "advice", "check_in", "avatar", "why"],
  properties: {
    reply: { type: "string" },
    why: { type: "string" },
    findings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "target", "note"],
        properties: {
          kind: { type: "string", enum: ["muscle", "cns"] },
          target: { type: "string" },
          note: { type: "string" },
        },
      },
    },
    advice: { type: "array", items: { type: "string" } },
    check_in: { type: ["string", "null"] },
    avatar: { type: "string", enum: ["neutral", "encouraging", "concerned"] },
    actions: { type: "array" },
    proposals: { type: "array" },
  },
};

function clip(value, n = 12000) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? null);
  return text.length > n ? text.slice(0, n) + "…" : text;
}

export default async function handler(req, res) {
  securityHeaders(res);
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  if (!sameOrigin(req)) return res.status(403).json({ error: "This request did not come from Myo." });
  const user = await signedInUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to use the coach." });
  if (!rateLimit(user.id, 20, 10 * 60 * 1000)) return res.status(429).json({ error: "The coach needs a short pause. Try again in a few minutes." });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "The coach is not configured on this server yet." });

  const body = req.body || {};
  const note = String(body.note || "").slice(0, 2000);
  const context = body.context || {};
  const data = body.data || {};
  const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
  const frames = Array.isArray(body.frames) ? body.frames.slice(0, 6) : [];

  const system = `You are Myo, a calm strength-sport coach.
Use the athlete's data. Separate three kinds of information:
1. Wearable measurements such as HRV, resting heart rate, sleep and strain.
2. Training-derived estimates such as muscle readiness and CNS indicators.
3. User-reported psychological data such as motivation, confidence, focus, stress, mental fatigue, journal notes and competition prep.
Never diagnose or treat a mental health condition. Never claim a psychological cause as proven. Use cautious language: tends to, lines up with, worth watching.
If the athlete describes crisis, self-harm, or a clinical concern, tell them to contact local emergency services or a qualified professional.
Keep replies to two to four short sentences unless they ask for a routine or a trend.
Return JSON only.`;

  const content = [
    {
      type: "text",
      text: [
        `Question: ${note || "(no text)"}`,
        `Mode: ${body.mode || "follow_up"}`,
        `Today context: ${clip(context, 8000)}`,
        `History window: ${clip(data, 10000)}`,
        "Psychological fields in context.mindset are user-reported. Wearable fields are measurements. CNS and muscle scores are estimates.",
      ].join("\n\n"),
    },
  ];
  for (const frame of frames) {
    if (frame && frame.data) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: String(frame.data).slice(0, 400000) } });
  }

  const messages = [];
  for (const turn of history) {
    if (!turn || !turn.role || !turn.text) continue;
    messages.push({ role: turn.role === "assistant" ? "assistant" : "user", content: String(turn.text).slice(0, 1500) });
  }
  messages.push({ role: "user", content });

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const out = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 900,
      system,
      messages,
    });
    const text = (out.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
    let parsed;
    try { parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, "")); }
    catch {
      parsed = { reply: text.slice(0, 800) || "I could not read a clear answer. Try asking again.", why: "", findings: [], advice: [], check_in: null, avatar: "neutral" };
    }
    const findings = (parsed.findings || []).filter((f) => (f.kind === "muscle" && MUSCLES.includes(f.target)) || (f.kind === "cns" && CNS.includes(f.target)));
    return res.status(200).json({
      reply: String(parsed.reply || "").slice(0, 1200),
      why: String(parsed.why || "").slice(0, 600),
      findings,
      advice: Array.isArray(parsed.advice) ? parsed.advice.slice(0, 4).map(String) : [],
      check_in: parsed.check_in || null,
      avatar: ["neutral", "encouraging", "concerned"].includes(parsed.avatar) ? parsed.avatar : "neutral",
      actions: Array.isArray(parsed.actions) ? parsed.actions.slice(0, 3) : [],
      proposals: Array.isArray(parsed.proposals) ? parsed.proposals.slice(0, 2) : [],
    });
  } catch (err) {
    return res.status(502).json({ error: "The coach could not answer just now. Try again." });
  }
}
