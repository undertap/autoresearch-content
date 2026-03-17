import Anthropic from "@anthropic-ai/sdk";
import type { PersonaScore } from "./types.js";

const EVOLVE_PROMPT = `You are an expert content strategist optimizing a {platform} post.

Here is the current post:
---
{content}
---

It was tested against {personaCount} synthetic audience personas. Here are the scores (1-10 scale) and feedback:

{scoreBreakdown}

Overall average: {avgScore}/10

Weakest dimensions:
{weakDimensions}

Generate an improved version of this post that:
1. Addresses the specific criticisms from low-scoring personas
2. Strengthens the weakest dimensions
3. Keeps what's working (high-scoring elements)
4. Maintains the core message and authentic voice
5. Stays appropriate for {platform} (length, tone, format)

Return ONLY the improved post text. No explanations, no markdown fences, no meta-commentary.`;

export async function evolveContent(
  client: Anthropic,
  content: string,
  scores: PersonaScore[],
  platform: string,
): Promise<string> {
  const avgScore =
    scores.reduce((sum, s) => sum + s.aggregate, 0) / scores.length;

  const scoreBreakdown = scores
    .map(
      (s) =>
        `- ${s.persona.name} (${s.persona.role}): hook=${s.score.hookStrength}, engage=${s.score.engagementLikelihood}, value=${s.score.valueScore}, authority=${s.score.authorityBuilding} — "${s.score.reasoning}"`,
    )
    .join("\n");

  // Find weakest dimensions across all personas
  const dims = {
    hookStrength: scores.reduce((s, p) => s + p.score.hookStrength, 0) / scores.length,
    engagementLikelihood: scores.reduce((s, p) => s + p.score.engagementLikelihood, 0) / scores.length,
    valueScore: scores.reduce((s, p) => s + p.score.valueScore, 0) / scores.length,
    authorityBuilding: scores.reduce((s, p) => s + p.score.authorityBuilding, 0) / scores.length,
  };

  const sorted = Object.entries(dims).sort(([, a], [, b]) => a - b);
  const weakDimensions = sorted
    .slice(0, 2)
    .map(([dim, val]) => `- ${dim}: ${val.toFixed(1)}/10`)
    .join("\n");

  const prompt = EVOLVE_PROMPT.replace("{content}", content)
    .replace("{personaCount}", String(scores.length))
    .replace("{scoreBreakdown}", scoreBreakdown)
    .replace("{avgScore}", avgScore.toFixed(1))
    .replace("{weakDimensions}", weakDimensions)
    .replaceAll("{platform}", platform);

  const response = await client.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  return response.content[0].type === "text" ? response.content[0].text : "";
}
