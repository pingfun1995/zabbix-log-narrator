/**
 * Minimal Zabbix 7.0 JSON-RPC client, just enough to pull recent problems.
 * Auth: Zabbix API token via Authorization: Bearer header (7.0+).
 */
export async function fetchZabbixProblems({ apiUrl, apiToken, hoursBack }) {
  const timeFrom = Math.floor(Date.now() / 1000) - hoursBack * 3600;

  const body = {
    jsonrpc: "2.0",
    method: "problem.get",
    params: {
      output: "extend",
      selectHosts: ["host"],
      selectTags: "extend",
      time_from: timeFrom,
      recent: true,
      sortfield: ["eventid"],
      sortorder: "DESC",
    },
    id: 1,
  };

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json-rpc",
      Authorization: `Bearer ${apiToken}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`Zabbix API HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  if (json.error) {
    throw new Error(`Zabbix API error: ${json.error.message} — ${json.error.data}`);
  }

  return json.result.map((p) => ({
    source: "zabbix",
    eventId: p.eventid,
    name: p.name,
    severity: p.severity,
    host: p.hosts?.[0]?.host ?? "unknown-host",
    time: new Date(Number(p.clock) * 1000).toISOString(),
    tags: (p.tags ?? []).map((t) => `${t.tag}:${t.value}`),
    resolved: p.r_eventid !== "0",
  }));
}
