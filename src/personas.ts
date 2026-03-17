import Anthropic from "@anthropic-ai/sdk";
import type { Persona } from "./types.js";

const PERSONA_PROMPT = `You are generating synthetic audience personas for content testing.

Given a target audience description, generate exactly {count} diverse personas. Each must be distinct in role, experience, preferences, and behavior.

Target audience: {audience}

Return a JSON array of personas. Each persona has:
- id: number (1-indexed)
- name: a realistic first name
- role: their job title / identity (e.g., "CTO at a Series B startup", "indie hacker", "VC partner")
- experienceYears: years of relevant experience
- contentPreference: what kind of content they prefer (e.g., "data-driven analysis", "hot takes", "storytelling", "tactical how-tos")
- platformBehavior: how they behave on social (e.g., "lurker who bookmarks", "active commenter", "prolific sharer", "contrarian replier")
- painPoints: array of 2-3 specific pain points
- interests: array of 2-3 specific interests

Make personas genuinely different — vary seniority, skepticism level, technical depth, and engagement style. Include at least one skeptic and one enthusiast.

Return ONLY the JSON array, no markdown fences.`;

export async function generatePersonas(
  client: Anthropic,
  audience: string,
  count: number,
): Promise<Persona[]> {
  const prompt = PERSONA_PROMPT.replace("{count}", String(count)).replace(
    "{audience}",
    audience,
  );

  const response = await client.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const raw =
    response.content[0].type === "text" ? response.content[0].text : "";
  const text = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
  return JSON.parse(text) as Persona[];
}
