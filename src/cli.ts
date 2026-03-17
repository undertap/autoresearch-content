#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { run } from "./runner.js";
import { generateReport, saveReport } from "./report.js";
import type { RunConfig } from "./types.js";

const program = new Command();

program
  .name("autoresearch-content")
  .description(
    "AI audience simulator that A/B tests your posts with synthetic personas",
  )
  .version("0.1.0")
  .requiredOption("-t, --topic <topic>", "Content topic or headline")
  .option("-d, --draft <path>", "Path to a draft file (otherwise auto-generates)")
  .requiredOption(
    "-a, --audience <audience>",
    "Target audience description",
  )
  .option("-p, --personas <count>", "Number of personas to generate", "20")
  .option("-r, --rounds <count>", "Number of evolution rounds", "5")
  .option(
    "--platform <platform>",
    "Target platform (twitter, linkedin, blog)",
    "twitter",
  )
  .option("-o, --output <path>", "Output report path", "./report.md")
  .action(async (opts) => {
    console.log(
      chalk.bold("\n🧬 autoresearch-content v0.1.0\n"),
    );

    if (!process.env.ANTHROPIC_API_KEY) {
      console.error(
        chalk.red("Error: ANTHROPIC_API_KEY environment variable is required."),
      );
      process.exit(1);
    }

    const config: RunConfig = {
      topic: opts.topic,
      audience: opts.audience,
      personaCount: parseInt(opts.personas, 10),
      rounds: parseInt(opts.rounds, 10),
      platform: opts.platform as RunConfig["platform"],
      outputPath: opts.output,
    };

    if (opts.draft) {
      config.draft = readFileSync(resolve(opts.draft), "utf-8");
    }

    console.log(chalk.dim(`Topic:    ${config.topic}`));
    console.log(chalk.dim(`Audience: ${config.audience}`));
    console.log(chalk.dim(`Platform: ${config.platform}`));
    console.log(chalk.dim(`Personas: ${config.personaCount}`));
    console.log(chalk.dim(`Rounds:   ${config.rounds}`));
    console.log("");

    const spinner = ora();

    const result = await run(config, {
      onStatus: (msg) => {
        spinner.start(msg);
      },
      onRoundStart: (round, total) => {
        spinner.succeed();
        console.log(
          chalk.cyan(`\n━━━ Round ${round}/${total} ━━━`),
        );
        spinner.start("Scoring with all personas...");
      },
      onRoundEnd: (_round, avgScore) => {
        spinner.succeed();
        const color = avgScore >= 7 ? chalk.green : avgScore >= 5 ? chalk.yellow : chalk.red;
        console.log(color(`  Average score: ${avgScore.toFixed(1)}/10`));
      },
      onPersonaScored: (name, score) => {
        const bar = "█".repeat(Math.round(score)) + "░".repeat(10 - Math.round(score));
        const color = score >= 7 ? chalk.green : score >= 5 ? chalk.yellow : chalk.red;
        process.stdout.write(
          `  ${chalk.dim(name.padEnd(15))} ${color(bar)} ${score.toFixed(1)}\n`,
        );
      },
    });

    spinner.succeed();
    console.log(chalk.bold("\n━━━ Results ━━━\n"));

    console.log(
      chalk.green(`Winner: Round ${result.winner.round} — ${result.winner.averageScore.toFixed(1)}/10`),
    );
    if (result.improvementPct > 0) {
      console.log(
        chalk.green(`Improvement: +${result.improvementPct.toFixed(1)}% over baseline`),
      );
    }

    console.log(chalk.dim("\nWinning version:"));
    console.log(chalk.white(result.winner.content));

    // Save report
    const report = generateReport(result);
    const outputPath = resolve(config.outputPath ?? "./report.md");
    saveReport(report, outputPath);
    console.log(chalk.dim(`\nFull report saved to ${outputPath}`));
  });

program.parse();
