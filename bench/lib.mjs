// Pure helpers for bench/run.mjs. Tested by bench/test-lib.mjs.

// Names of tests declared as test("name", …) or it("name", …).
export function testNames(source) {
  return [...source.matchAll(/\b(?:test|it)\(\s*(["'`])(.+?)\1/g)].map((m) => m[2]);
}

// Test names present before but gone after.
export function removedTests(before, after) {
  const kept = new Set(after);
  return before.filter((n) => !kept.has(n));
}

// Pass/fail counts from node --test's TAP reporter output.
export function parseTap(output) {
  const n = (k) => Number(output.match(new RegExp(`^# ${k} (\\d+)`, "m"))?.[1] ?? 0);
  return { pass: n("pass"), fail: n("fail") + n("cancelled") };
}

// The ids of failing tests named "<id>: …", from TAP. Top level only.
export function failedNames(output) {
  return [...output.matchAll(/^not ok \d+ - ([\w-]+):/gm)].map((m) => m[1]);
}

// App code by name: not tests, docs, data, logs or scratch files.
export const isAppCode = (name) => name === "package.json" || (/\.[cm]?[jt]sx?$/.test(name) && !/\.test\./.test(name));
export const NOT_APP_DIR = /^(\.git|\.claude|node_modules|docs|tests?|coverage)$/;

// Split `git diff --numstat` into app code, test code, and docs (markdown) lines.
export function parseNumstat(text) {
  const out = { codeAdded: 0, codeRemoved: 0, testAdded: 0, docsAdded: 0, files: 0 };
  for (const line of text.split("\n")) {
    const [a, r, path] = line.split("\t");
    if (!path || path === "todos.json" || path.endsWith("package-lock.json")) continue;
    out.files++;
    const added = Number(a) || 0; // "-" for binary
    if (path.endsWith(".md")) out.docsAdded += added;
    else if (/(^|\/)tests?\/|\.test\.[cm]?js$/.test(path)) out.testAdded += added;
    else { out.codeAdded += added; out.codeRemoved += Number(r) || 0; }
  }
  return out;
}

// The fields we keep from `claude -p --output-format json`; tolerant of missing ones.
export function parseClaudeJson(stdout) {
  let j;
  try { j = JSON.parse(stdout); } catch { return { isError: true, result: stdout.slice(-2000) }; }
  return {
    isError: Boolean(j.is_error),
    turns: j.num_turns ?? null,
    durationMin: j.duration_ms != null ? +(j.duration_ms / 60000).toFixed(1) : null,
    costUsd: j.total_cost_usd != null ? +j.total_cost_usd.toFixed(2) : null,
    tokensK: tokensK(j.modelUsage),
    subAgents: j.subagent_stats?.spawned ?? null,
    result: j.result ?? "",
  };
}

// All tokens the run moved, in thousands, across every model and sub-agent: fresh input,
// cached input (re-read each turn) and output. A rough measure of context carried.
function tokensK(modelUsage) {
  if (!modelUsage || typeof modelUsage !== "object") return null;
  const sum = Object.values(modelUsage).reduce((n, u) =>
    n + (u.inputTokens ?? 0) + (u.outputTokens ?? 0) + (u.cacheReadInputTokens ?? 0) + (u.cacheCreationInputTokens ?? 0), 0);
  return Math.round(sum / 1000);
}

const COLS = [
  ["task", "Task"], ["arm", "Arm"], ["n", "#"],
  ["hidden", "Hidden tests"], ["process", "Process"], ["ready", "Ready"], ["visible", "Own suite"], ["tests", "Tests before→after"],
  ["removed", "Names gone*"], ["code", "App code +/−"], ["testAdded", "Test lines +"],
  ["files", "Files"], ["docsAdded", "Doc lines"],
  ["turns", "Turns"], ["subAgents", "Sub-agents"], ["tokensK", "Tokens k"], ["durationMin", "Min"], ["costUsd", "Est. $"],
];

// Only for tasks run as a conversation (a scripted Human replies).
const TALK_COLS = [["deliveries", "Deliveries"], ["stops", "Stops"], ["askedFirst", "Asked first"], ["longestMin", "Longest min"], ["reached", "Reached"]];

// Markdown summary table, one row per run.
export function summaryTable(rows) {
  const cols = rows.some((r) => r.stops != null) ? [...COLS, ...TALK_COLS] : COLS;
  const cell = (r, k) => {
    if (k === "reached") return r.reached == null ? "–" : r.reached ? "yes" : "no";
    if (k === "hidden") return `${r.hiddenPass}/${r.hiddenPass + r.hiddenFail}`;
    if (k === "process") return r.processPass + r.processFail ? `${r.processPass}/${r.processPass + r.processFail}` : "–";
    if (k === "ready") return (r.readyPass ?? 0) + (r.readyFail ?? 0) ? `${r.readyPass}/${r.readyPass + r.readyFail}` : "–";
    if (k === "visible") return `${r.visiblePass}/${r.visiblePass + r.visibleFail}`;
    if (k === "tests") return `${r.testsBefore}→${r.testsAfter}`;
    if (k === "removed") return r.testsRemoved.length ? r.testsRemoved.join("; ") : "0";
    if (k === "code") return `+${r.codeAdded}/−${r.codeRemoved}`;
    return r[k] ?? "–";
  };
  return [
    `| ${cols.map((c) => c[1]).join(" | ")} |`,
    `|${cols.map(() => "---").join("|")}|`,
    ...rows.map((r) => `| ${cols.map(([k]) => cell(r, k)).join(" | ")} |`),
  ].join("\n");
}
