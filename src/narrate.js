import Anthropic from "@anthropic-ai/sdk";

const SYSTEM_PROMPT = `You are an SRE writing a shift-handover note, not a monitoring dashboard.
Given a list of Zabbix problems and log lines from the last period, write a short narrative
report in Markdown: what happened, roughly when, which systems, and — only when the evidence
actually supports it — a plausible connection between events (e.g. "the disk warnings on
db-2 line up with the timeouts logged by app-server 10 minutes later"). Do not invent a root
cause you cannot support from the data. If nothing notable happened, say so in one line instead
of padding the report. No preamble, no restating these instructions, just the report.`;

export async function buildNarrative(events, { periodLabel }) {
  const client = new Anthropic();

  if (events.length === 0) {
    return `# Narrative report — ${periodLabel}\n\nNo Zabbix problems and no matching log lines in this period. Quiet.\n`;
  }

  const sorted = [...events].sort((a, b) => new Date(a.time) - new Date(b.time));

  const response = await client.messages.create({
    model: "claude-opus-5",
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Period: ${periodLabel}\n\nEvents (chronological, JSON):\n${JSON.stringify(sorted, null, 2)}`,
      },
    ],
  });

  const text = response.content.find((b) => b.type === "text")?.text ?? "";
  return `# Narrative report — ${periodLabel}\n\n${text}\n`;
}

/**
 * No-API-key smoke test: skips Claude, lists the collected events as-is so you
 * can verify the collection pipeline (Zabbix + logs) before spending a real call.
 */
export function dryRunNarrative(events, { periodLabel }) {
  if (events.length === 0) {
    return `# Narrative report (DRY RUN — no Claude call) — ${periodLabel}\n\nNo events collected in this period.\n`;
  }
  const sorted = [...events].sort((a, b) => new Date(a.time) - new Date(b.time));
  const lines = sorted.map((e) =>
    e.source === "zabbix"
      ? `- \`${e.time}\` [zabbix/${e.host}] sev ${e.severity}: ${e.name}`
      : `- \`${e.time}\` [log/${e.label}] ${e.level}: ${e.line}`,
  );
  return `# Narrative report (DRY RUN — no Claude call) — ${periodLabel}\n\n${sorted.length} event(s) collected:\n\n${lines.join("\n")}\n`;
}
