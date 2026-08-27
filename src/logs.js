import { readFile } from "node:fs/promises";

// Matches a leading ISO-8601 timestamp or a common [YYYY-MM-DD HH:MM:SS] bracket.
const TIMESTAMP_RE =
  /^\[?(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\]?/;

function parseLineTimestamp(line) {
  const match = line.match(TIMESTAMP_RE);
  if (!match) return null;
  const d = new Date(match[1].replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function parseLogFile({ path, label, levels }, { hoursBack }) {
  const cutoff = Date.now() - hoursBack * 3600 * 1000;
  const levelRe = new RegExp(`\\b(${levels.join("|")})\\b`, "i");

  let raw;
  try {
    raw = await readFile(path, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }

  const events = [];
  for (const line of raw.split("\n")) {
    if (!line.trim() || !levelRe.test(line)) continue;

    const ts = parseLineTimestamp(line);
    if (ts && ts.getTime() < cutoff) continue; // outside window (only when we can tell)

    events.push({
      source: "log",
      label,
      time: (ts ?? new Date()).toISOString(),
      level: line.match(levelRe)[1].toUpperCase(),
      line: line.trim().slice(0, 500),
    });
  }
  return events;
}
