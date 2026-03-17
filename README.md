# autoresearch-content

AI audience simulator that A/B tests your posts with synthetic personas.

Inspired by Karpathy's autoresearch — but for content optimization. Generate 20+ synthetic audience personas, have them score your content, then evolve it through multiple rounds of feedback.

## Quick Start

```bash
npm install
npm run build

# Run with a topic
autoresearch-content \
  --topic "Why AI agents need better coordination primitives" \
  --audience "AI founders, technical builders, VCs interested in AI agents" \
  --rounds 5 \
  --personas 20 \
  --platform twitter

# Or provide an existing draft
autoresearch-content \
  --topic "AI coordination" \
  --draft ./my-draft.md \
  --audience "AI founders, technical builders" \
  --rounds 3
```

## How It Works

1. **Persona Generation** — Spawns N synthetic personas matching your target audience, each with distinct roles, preferences, and behavior patterns.

2. **Content Scoring** — Each persona reads the post and scores it on hook strength, engagement likelihood, value, and authority building (1-10).

3. **Evolutionary Loop** — Weak spots are identified, content is improved, and re-tested. Runs N rounds autonomously.

4. **Report** — Outputs a ranked list of variants with per-persona breakdowns, evolution summary, and the winning version.

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `-t, --topic` | Content topic (required) | — |
| `-d, --draft` | Path to draft file | auto-generates |
| `-a, --audience` | Target audience description (required) | — |
| `-p, --personas` | Number of personas | 20 |
| `-r, --rounds` | Evolution rounds | 5 |
| `--platform` | twitter, linkedin, blog | twitter |
| `-o, --output` | Report output path | ./report.md |

## Requirements

- Node.js 18+
- `ANTHROPIC_API_KEY` environment variable
