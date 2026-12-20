// Backup joint finder for lift video analysis. Frames are not stored.
import Anthropic from "@anthropic-ai/sdk";
import { signedInUser, rateLimit, sameOrigin, securityHeaders } from "./_guard.js";

const JOINTS = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"];
const MAX_FRAMES = 30;
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;

export default async function handler(req, res) {
  securityHeaders(res);
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  if (!sameOrigin(req)) return res.status(403).json({ error: "This request did not come from Myo." });
  const user = await signedInUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to analyse a set." });
  if (!rateLimit("pose:" + user.id, 8, 10 * 60 * 1000)) return res.status(429).json({ error: "Wait a few minutes before analysing another set." });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "Pose analysis is not configured on this server yet." });

  const frames = Array.isArray(req.body && req.body.frames) ? req.body.frames.slice(0, MAX_FRAMES) : [];
  if (!frames.length) return res.status(400).json({ error: "Send the video frames to analyse." });
  for (const frame of frames) {
    if (!frame || !B64.test(String(frame.data || ""))) return res.status(400).json({ error: "A frame was not readable." });
  }

  const content = [{ type: "text", text: "Place the shoulder, elbow, wrist, hip, knee and ankle on the side of the lifter facing the camera. Coordinates are fractions of width and height. If the lifter is not visible, set found to false." }];
  frames.forEach((frame, i) => {
    content.push({ type: "text", text: "Frame " + i });
    content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: frame.data } });
  });

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const out = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 2000,
      messages: [{ role: "user", content }],
    });
    const text = (out.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
    let parsed;
    try { parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, "")); }
    catch { parsed = { frames: frames.map((_, index) => ({ index, found: false, side: "unknown" })) }; }
    return res.status(200).json({ frames: parsed.frames || [] });
  } catch {
    return res.status(502).json({ error: "The pose service could not read those frames." });
  }
}
