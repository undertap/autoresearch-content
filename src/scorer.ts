import Anthropic from "@anthropic-ai/sdk";
import type { Persona, PersonaScore, ContentScore } from "./types.js";

const SCORE_PROMPT = `You are {personaName}, a {personaRole} with {years} years of experience.

Your content preferences: {contentPreference}
Your platform behavior: {platformBehavior}
Your pain points: {painPoints}
Your interests: {interests}

You're scrolling {platform} and see this post:

---
{content}
---

Score this post honestly from YOUR perspective on these dimensions (1-10 each):
- hookStrength: Would you stop scrolling for this? (1=instant skip, 10=must read)
- engagementLikelihood: Would you engage (like/comment/share)? (1=never, 10=definitely sharing)
- valueScore: Does this teach you something useful? (1=nothing new, 10=genuinely insightful)
- authorityBuilding: Would you follow this person? (1=no interest, 10=instant follow)
- reasoning: 1-2 sentences explaining your honest reaction as this persona

Return ONLY a JSON object with these 5 fields. No markdown fences.`;

export async function scoreContent(
  client: Anthropic,
  personas: Persona[],
  content: string,
  platform: string,
): Promise<PersonaScore[]> {
  // Score in parallel batches of 5
  const batchSize = 5;
  const results: PersonaScore[] = [];

  for (let i = 0; i < personas.length; i += batchSize) {
    const batch = personas.slice(i, i + batchSize);
    const promises = batch.map(async (persona) => {
      const prompt = SCORE_PROMPT.replace("{personaName}", persona.name)
        .replace("{personaRole}", persona.role)
        .replace("{years}", String(persona.experienceYears))
        .replace("{contentPreference}", persona.contentPreference)
        .replace("{platformBehavior}", persona.platformBehavior)
        .replace("{painPoints}", persona.painPoints.join(", "))
        .replace("{interests}", persona.interests.join(", "))
        .replace("{platform}", platform)
        .replace("{content}", content);

      const response = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 512,
        messages: [{ role: "user", content: prompt }],
      });

      const raw =
        response.content[0].type === "text" ? response.content[0].text : "";
      const text = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
      const score = JSON.parse(text) as ContentScore;
      const aggregate =
        (score.hookStrength +
          score.engagementLikelihood +
          score.valueScore +
          score.authorityBuilding) /
        4;

      return { persona, score, aggregate } as PersonaScore;
    });

    const batchResults = await Promise.all(promises);
    results.push(...batchResults);
  }

  return results;
}
