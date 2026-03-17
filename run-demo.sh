#!/bin/bash
cd "$(dirname "$0")"
npx tsx src/cli.ts \
  --topic "I stopped A/B testing my posts. AI does it now." \
  --audience "AI founders, technical builders, indie hackers" \
  --personas 8 \
  --rounds 3 \
  --platform twitter \
  --output /tmp/demo-report.md
