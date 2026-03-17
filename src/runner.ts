import Anthropic from "@anthropic-ai/sdk";
import type { RunConfig, RunResult, ContentVariant } from "./types.js";
import { generatePersonas } from "./personas.js";
import { scoreContent } from "./scorer.js";
import { evolveContent } from "./evolver.js";

export interface RunCallbacks {
  onStatus: (msg: string) => void;
  onRoundStart: (round: number, total: number) => void;
  onRoundEnd: (round: number, avgScore: number) => void;
  onPersonaScored: (name: string, score: number) => void;
}

const DRAFT_PROMPT = `Write a {platform} post about the following topic. Make it compelling and authentic — this is a real post, not a template. Match the tone and length appropriate for {platform}.

Topic: {topic}

Return ONLY the post text. No meta-commentary.`;

export async function run(
  config: RunConfig,
  callbacks: RunCallbacks,
): Promise<RunResult> {
  const client = new Anthropic();
  const variants: ContentVariant[] = [];

  // Step 1: Generate personas
  callbacks.onStatus(`Spawning ${config.personaCount} audience personas...`);
  const personas = await generatePersonas(
    client,
    config.audience,
    config.personaCount,
  );
  callbacks.onStatus(`${personas.length} personas ready.`);

  // Step 2: Generate initial draft if none provided
  let currentContent: string;
  if (config.draft) {
    currentContent = config.draft;
    callbacks.onStatus("Using provided draft.");
  } else {
    callbacks.onStatus("Generating initial draft...");
    const resp = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: DRAFT_PROMPT.replaceAll("{platform}", config.platform).replace(
            "{topic}",
            config.topic,
          ),
        },
      ],
    });
    currentContent =
      resp.content[0].type === "text" ? resp.content[0].text : "";
    callbacks.onStatus("Initial draft generated.");
  }

  // Step 3: Evolutionary rounds
  for (let round = 1; round <= config.rounds; round++) {
    callbacks.onRoundStart(round, config.rounds);

    // Score current content
    const scores = await scoreContent(
      client,
      personas,
      currentContent,
      config.platform,
    );

    for (const ps of scores) {
      callbacks.onPersonaScored(ps.persona.name, ps.aggregate);
    }

    const avgScore =
      scores.reduce((sum, s) => sum + s.aggregate, 0) / scores.length;

    const variant: ContentVariant = {
      id: round,
      round,
      content: currentContent,
      scores,
      averageScore: avgScore,
    };
    variants.push(variant);

    callbacks.onRoundEnd(round, avgScore);

    // Evolve for next round (skip on last round)
    if (round < config.rounds) {
      callbacks.onStatus("Evolving content based on feedback...");
      currentContent = await evolveContent(
        client,
        currentContent,
        scores,
        config.platform,
      );
    }
  }

  // Find winner
  const winner = [...variants].sort(
    (a, b) => b.averageScore - a.averageScore,
  )[0];
  const baseline = variants[0].averageScore;
  const improvementPct =
    baseline > 0
      ? ((winner.averageScore - baseline) / baseline) * 100
      : 0;

  return { config, personas, variants, winner, improvementPct };
}
