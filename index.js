import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { fetchZabbixProblems } from "./src/zabbix.js";
import { parseLogFile } from "./src/logs.js";
import { buildNarrative, dryRunNarrative } from "./src/narrate.js";

async function loadConfig() {
  const configPath = process.argv[2] ?? "./config.json";
  try {
    return JSON.parse(await readFile(configPath, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") {
      throw new Error(
        `Config not found at ${configPath}. Copy config.example.json to config.json and fill it in.`,
      );
    }
    throw err;
  }
}

async function main() {
  const config = await loadConfig();
  const hoursBack = config.zabbix?.hoursBack ?? 24;

  const events = [];

  if (config.zabbix?.apiUrl && config.zabbix?.apiToken) {
    console.log(`Fetching Zabbix problems from the last ${hoursBack}h...`);
    events.push(...(await fetchZabbixProblems(config.zabbix)));
  }

  for (const logCfg of config.logs ?? []) {
    console.log(`Scanning log ${logCfg.path}...`);
    events.push(...(await parseLogFile(logCfg, { hoursBack })));
  }

  const periodLabel = `${new Date(Date.now() - hoursBack * 3600 * 1000).toISOString()} → ${new Date().toISOString()}`;
  const dryRun = process.env.NARRATE_DRY_RUN === "1";

  console.log(
    dryRun
      ? `Collected ${events.length} event(s). Dry run — skipping Claude.`
      : `Collected ${events.length} event(s). Asking Claude to write the narrative...`,
  );
  const report = dryRun
    ? dryRunNarrative(events, { periodLabel })
    : await buildNarrative(events, { periodLabel });

  const outDir = config.output?.dir ?? "./reports";
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, `report-${new Date().toISOString().slice(0, 10)}.md`);
  await writeFile(outPath, report, "utf8");

  console.log(`Report written to ${outPath}`);
}

main().catch((err) => {
  if (err instanceof Anthropic.AuthenticationError) {
    console.error("Anthropic API authentication failed — check ANTHROPIC_API_KEY.");
  } else if (err instanceof Anthropic.RateLimitError) {
    console.error("Rate limited by the Anthropic API — try again shortly.");
  } else if (err instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${err.status}: ${err.message}`);
  } else {
    console.error(err.message);
  }
  process.exitCode = 1;
});
