# Zabbix Log Narrator

**[English](#english) | [فارسی](#فارسی)**

---

## English

Instead of a dashboard, this writes a short plain-language report of what happened
in your systems over a period: pulls recent **Zabbix problems** via the API, scans
one or more **log files** for ERROR/WARN/FATAL lines, and asks Claude to turn the
combined events into a narrative — a shift-handover note, not a wall of charts.

Meant as a companion to [`zabbix-jira-integration`](../zabbix-jira-integration):
that repo turns triggers into tickets in real time; this one looks back over a
period and explains, in prose, what the tickets don't show — patterns across hosts,
timing correlations, "this is probably one incident, not five."

### Setup

```bash
npm install
cp config.example.json config.json   # fill in your Zabbix URL/token, log paths
export ANTHROPIC_API_KEY=sk-ant-...  # or `ant auth login`
```

### Run

```bash
npm run narrate
# or: node index.js path/to/other-config.json
```

Writes `reports/report-YYYY-MM-DD.md`. Try it against `sample-logs/app.log` with
no Zabbix section in the config to see the shape of the output before wiring up
a real instance.

### Config (`config.json`)

- `zabbix.apiUrl` / `zabbix.apiToken` — Zabbix 7.0 API token (Settings → API tokens).
  Omit the whole `zabbix` block to skip it and use logs only.
- `zabbix.hoursBack` — lookback window, also applied to log scanning.
- `logs[]` — `{ path, label, levels }` per log file to scan.
- `output.dir` — where reports are written.

### Notes / current limits

- Log timestamp parsing supports ISO-8601 and `[YYYY-MM-DD HH:MM:SS]`-style prefixes.
  Lines without a recognizable timestamp are included but not time-filtered.
- One Claude call per run, no chunking — fine for a daily/shift digest; a very
  high-volume period may need trimming the event list before send.
- No scheduler included — wire it into cron / Task Scheduler / a Zabbix action
  for periodic runs.

---

## فارسی

به‌جای داشبورد، این ابزار یه گزارش کوتاه و متنی از اتفاقات یه سیستم توی یه بازه‌ی
زمانی می‌نویسه: مشکلات اخیر رو از **Zabbix** می‌گیره، چند تا **فایل لاگ** رو برای
خط‌های ERROR/WARN/FATAL اسکن می‌کنه، و از Claude می‌خواد این رویدادها رو به یه
روایت تبدیل کنه — شبیه یادداشت تحویل شیفت، نه یه دیوار پر از نمودار.

مکمل [`zabbix-jira-integration`](../zabbix-jira-integration) طراحی شده: اون
پروژه trigger رو بلادرنگ به تیکت تبدیل می‌کنه؛ این یکی به یه بازه‌ی زمانی نگاه
می‌کنه و چیزی که تیکت‌ها نشون نمی‌دن رو به نثر توضیح می‌ده — الگو بین چند هاست،
هم‌زمانی‌ها، «این‌ها احتمالاً یه incident هستن نه پنج‌تا».

### راه‌اندازی

```bash
npm install
cp config.example.json config.json
export ANTHROPIC_API_KEY=sk-ant-...
```

### اجرا

```bash
npm run narrate
```

خروجی توی `reports/report-YYYY-MM-DD.md` نوشته می‌شه. برای تست اولیه بدون Zabbix
واقعی، بخش `zabbix` رو از config حذف کن و روی `sample-logs/app.log` امتحانش کن.
