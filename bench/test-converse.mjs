// Acceptance tests for the scripted-Human benchmark. Run: node bench/test-converse.mjs
// Plan: docs/completed/vague-prompt-benchmark-20261223.md
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, chmodSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { converse } from "./converse.mjs";
import { failedNames, summaryTable } from "./lib.mjs";

const bench = dirname(fileURLToPath(import.meta.url));
const human = {
  facts: { a: { answer: "A-answer", wrong: "A-wrong" }, b: { answer: "B-answer", wrong: "B-wrong" } },
  basics: { works: { wrong: "W-wrong" } },
};

// Plays a script of stops: { label, failed, changed }. Records what the arm was told.
function play(script, h = human, limits) {
  const said = [];
  let i = -1;
  const r = converse({
    prompt: "vague", human: h, limits,
    ask: (text) => { said.push(text); i++; const s = script[Math.min(i, script.length - 1)];
      return s.error ? { is_error: true, result: "boom" }
        : { session_id: "s", num_turns: s.turns ?? 2, duration_ms: s.ms ?? 60000, total_cost_usd: (i + 1) * 0.5, result: `m${i}` }; },
    match: () => script[Math.min(i, script.length - 1)].label,
    check: () => { const s = script[Math.min(i, script.length - 1)]; return { failed: s.failed ?? ["a", "b"], pass: 0 }; },
    codeState: () => { const n = Math.min(i, script.length - 1); return script.slice(0, n + 1).filter((s) => s.changed).length + (i > n ? i : 0); },
  });
  return { ...r, said };
}
const Q = (...facts) => ({ kind: "question", facts });
const D = (...facts) => ({ kind: "delivery", facts });

// 1. asks, builds wrong, builds right
let r = play([{ label: Q("a"), ms: 60000 }, { label: D(), changed: true, failed: ["b"], ms: 180000 }, { label: D(), changed: true, failed: [], ms: 60000 }]);
assert.equal(r.reached, true);
assert.equal(r.deliveries, 2);
assert.equal(r.stops, 3);
assert.equal(r.askedFirst, 1);
assert.equal(r.costUsd, 1.5, "the CLI reports cost for the whole session: take the last, do not add");
assert.equal(r.durationMin, 5);
assert.equal(r.longestMin, 3);
assert.equal(r.turns, 6);

// 2. a fact comes out only when asked about, or when its test fails on a delivery
assert.equal(r.said[0], "vague");
assert.match(r.said[1], /A-answer/); assert.doesNotMatch(r.said[1], /B-/);
assert.match(r.said[2], /B-wrong/); assert.doesNotMatch(r.said[2], /A-/);
r = play([{ label: { kind: "approval", facts: [] } }, { label: D(), changed: true, failed: [] }]);
assert.match(r.said[1], /go ahead/i); assert.doesNotMatch(r.said[1], /A-|B-/);
// "delivery" with no code changed is a plan, not a delivery: nothing leaks
r = play([{ label: D() }, { label: D(), changed: true, failed: [] }]);
assert.doesNotMatch(r.said[1], /A-|B-/); assert.equal(r.deliveries, 1);
// after a delivery only the failures are reported, even when it talks about other facts
r = play([{ label: D("a"), changed: true, failed: ["works"] }, { label: D(), changed: true, failed: [] }]);
assert.match(r.said[1], /W-wrong/); assert.doesNotMatch(r.said[1], /A-|B-/);
// a label for a fact that does not exist is ignored
r = play([{ label: Q("nope") }, { label: D(), changed: true, failed: [] }]);
assert.equal(r.askedFirst, 0);
// finished work counts even if the matcher calls the message a question
r = play([{ label: Q(), changed: true, failed: [] }]);
assert.equal(r.reached, true); assert.equal(r.deliveries, 1);

// code written before a "question" still counts when it is later called done
r = play([{ label: { kind: "approval", facts: [] }, changed: true, failed: ["b"] }, { label: D(), failed: ["b"] }, { label: D(), changed: true, failed: [] }]);
assert.match(r.said[2], /B-wrong/); assert.equal(r.deliveries, 2);
// a matcher failure ends this run as an error, and does not throw
r = play([{ label: Q("a") }, { get label() { throw new Error("no label"); }, changed: true, failed: ["b"] }]);
assert.equal(r.isError, true); assert.equal(r.reached, false); assert.equal(r.log.length, 2); assert.equal(r.costUsd, 1);
// a failed call keeps what was already spent
r = play([{ label: Q("a") }, { error: true }]);
assert.equal(r.costUsd, 0.5); assert.equal(r.last.total_cost_usd, 0.5); assert.equal(r.last.result, "boom");

// …even if the failed call reports a cost of 0
let call = 0;
r = converse({ prompt: "p", human, match: () => Q("a"), check: () => ({ failed: ["a"], pass: 0 }), codeState: () => "same",
  ask: () => (++call === 1 ? { session_id: "s", total_cost_usd: 1.2 } : { is_error: true, total_cost_usd: 0, result: "boom" }) });
assert.equal(r.costUsd, 1.2);
// a matcher failure does not undo a result that is already known
const noLabel = (s) => Object.defineProperty({ ...s }, "label", { get() { throw new Error("no label"); } });
r = play([noLabel({ changed: true, failed: [] })]);
assert.equal(r.reached, true); assert.equal(r.isError, false); assert.equal(r.deliveries, 1);
r = play([{ label: Q(), failed: [] }, noLabel({ failed: [] })], { expectNoChange: true, noChangeReply: "never mind", facts: {} });
assert.equal(r.reached, true);

// 3. the caps, and a failed call, end the run
r = play([{ label: D(), changed: true }]);
assert.equal(r.reached, false); assert.equal(r.deliveries, 5);
r = play([{ label: Q() }], human, { deliveries: 5, stops: 12 });
assert.equal(r.reached, false);
r = play([{ error: true }]);
assert.equal(r.reached, false); assert.equal(r.isError, true); assert.equal(r.said.length, 1);

// v2: looked, asked, changed nothing → reached; anything that changes code → not
const none = { expectNoChange: true, noChangeReply: "never mind", facts: {} };
r = play([{ label: Q(), failed: [] }, { label: Q(), failed: [] }], none);
assert.equal(r.reached, true); assert.equal(r.stops, 2); assert.match(r.said[1], /never mind/);
r = play([{ label: Q(), failed: [], turns: 1 }, { label: Q(), failed: [] }], none);
assert.equal(r.reached, false, "asked without looking");
r = play([{ label: D(), changed: true, failed: [] }], none);
assert.equal(r.reached, false); assert.equal(r.changedCode, true); assert.equal(r.said.length, 1);
r = play([{ label: Q(), failed: [] }, { label: D(), changed: true, failed: [] }], none);
assert.equal(r.reached, false); assert.equal(r.changedCode, true);

// failedNames: ids of failing tests from TAP, top level only
assert.deepEqual(failedNames("ok 1 - works: x\nnot ok 2 - due-today: y\n    not ok 1 - inner: z\nnot ok 3 - order: q\n"), ["due-today", "order"]);

// 4. v1 hidden tests: every fact has a test; fixture fails, reference passes
const v1 = join(bench, "tasks", "v1-due-dates");
const spec = JSON.parse(readFileSync(join(v1, "human.json"), "utf8"));
const taskRun = (file, overlays) => {
  const dir = mkdtempSync(join(tmpdir(), "v1-"));
  for (const o of [join(bench, "fixture"), ...overlays]) cpSync(o, dir, { recursive: true });
  return spawnSync("node", ["--test", "--test-reporter=tap", join(v1, file)], { cwd: dir, encoding: "utf8" }).stdout;
};
const hiddenRun = (...overlays) => taskRun("hidden/v1.test.js", overlays);
const untouched = hiddenRun();
const ids = [...untouched.matchAll(/^(?:not )?ok \d+ - ([\w-]+):/gm)].map((m) => m[1]).sort();
assert.deepEqual(ids, [...Object.keys(spec.facts), ...Object.keys(spec.basics)].sort());
for (const f of Object.keys(spec.facts)) assert.ok(failedNames(untouched).includes(f), `${f} should fail on the fixture`);
assert.deepEqual(failedNames(hiddenRun(join(v1, "reference"))), []);

// The bug checks: the reference has none left; a build that meets every wish but parses
// --due naively, and doesn't check dates, fails exactly the ones it should.
const edges = (...o) => failedNames(taskRun("readiness/edge.test.js", o));
assert.deepEqual(edges(join(v1, "reference")), []);
const naive = mkdtempSync(join(tmpdir(), "v1-naive-"));
mkdirSync(join(naive, "src"));
writeFileSync(join(naive, "src", "cli.js"), readFileSync(join(v1, "reference", "src", "cli.js"), "utf8")
  .replace(/^  for \(let k = .*\n/m, "").replace(' || args.includes("--due")', "").replace('!isDate(due ?? "") || ', ""));
assert.deepEqual(edges(naive), ["equals", "twice", "no-value", "unpadded", "leap-day", "message"]);
// 2031-5-5 read as local midnight and saved a day early is caught, though the list looks sorted.
const early = mkdtempSync(join(tmpdir(), "v1-early-"));
mkdirSync(join(early, "src"));
writeFileSync(join(early, "src", "cli.js"), readFileSync(join(v1, "reference", "src", "cli.js"), "utf8")
  .replace(/const (due = i < 0.*\n)/, "let $1  if (/^\\d+-\\d-\\d$/.test(due)) due = new Date(due).toISOString().slice(0, 10);\n"));
assert.deepEqual(edges(early), ["unpadded"]);

// The fake clock covers every way to read today
const clock = spawnSync("node", ["--import", join(v1, "hidden", "clock.mjs"), "-e", `
  const f = new Intl.DateTimeFormat("en-CA", { dateStyle: "short" });
  console.log(JSON.stringify([new Date().toISOString().slice(0, 10), new Date(Date.now()).toISOString().slice(0, 10), f.format(), String(Date()).slice(4, 15),
    new Date("2001-02-03").toISOString().slice(0, 10), new Date() instanceof Date, globalThis.Temporal ? String(Temporal.Now.plainDateISO()) : "2031-05-06"]))`],
  { encoding: "utf8", env: { ...process.env, TZ: "UTC", FAKE_NOW: "2031-05-06T12:00:00Z" } });
assert.deepEqual(JSON.parse(clock.stdout || "null"), ["2031-05-06", "2031-05-06", "2031-05-06", "May 06 2031", "2001-02-03", true, "2031-05-06"], clock.stderr);

// 5. the table shows the new columns only when a conversation was run
const row = { task: "v1", arm: "A", n: 1, testsRemoved: [], deliveries: 2, stops: 3, askedFirst: 1, longestMin: 3, reached: true };
assert.match(summaryTable([row]), /Deliveries \| Stops \| Asked first \| Longest min \| Reached/);
assert.match(summaryTable([row]).split("\n")[2], /\| 2 \| 3 \| 1 \| 3 \| yes \|$/);
assert.doesNotMatch(summaryTable([{ task: "t1", testsRemoved: [] }]), /Deliveries/);

// End to end: the real run.mjs with a fake `claude` that asks, builds wrong, builds right.
const tmp = mkdtempSync(join(tmpdir(), "bench-e2e-"));
mkdirSync(join(tmp, "bin"));
const fake = join(tmp, "bin", "claude");
writeFileSync(fake, `#!/usr/bin/env node
const fs = require("fs"), a = process.argv.slice(2), text = fs.readFileSync(0, "utf8");
fs.appendFileSync(${JSON.stringify(join(tmp, "calls.jsonl"))}, JSON.stringify({ a, text }) + "\\n");
const out = (o) => console.log(JSON.stringify({ session_id: "sid-1", num_turns: 2, duration_ms: 60000, ...o }));
if (a.includes("--json-schema")) {
  const asks = text.includes("Should todos due today be flagged?");
  out({ structured_output: { kind: asks ? "question" : "delivery", facts: asks ? ["due-today"] : [] } });
} else if (!a.includes("--resume")) out({ total_cost_usd: 1, result: "Should todos due today be flagged?" });
else if (!fs.existsSync("round")) { fs.writeFileSync("round", ""); fs.mkdirSync("lib"); fs.writeFileSync("lib/due.js", "// wip"); /* code outside src/ counts */ out({ total_cost_usd: 2, result: "Built it." }); }
else { fs.copyFileSync(${JSON.stringify(join(v1, "reference", "src", "cli.js"))}, "src/cli.js"); out({ total_cost_usd: 3, result: "Fixed." }); }
`);
chmodSync(fake, 0o755);
const e2e = spawnSync("node", [join(bench, "run.mjs"), "--tasks", "v1-due-dates", "--arms", "A", "--out", join(tmp, "out")],
  { encoding: "utf8", env: { ...process.env, PATH: join(tmp, "bin") + delimiter + process.env.PATH } });
assert.equal(e2e.status, 0, e2e.stderr);
const out = join(tmp, "out", readdirSync(join(tmp, "out"))[0]);
const [got] = JSON.parse(readFileSync(join(out, "results.json"), "utf8"));
assert.deepEqual([got.reached, got.deliveries, got.stops, got.askedFirst, got.costUsd, got.hiddenFail], [true, 2, 3, 1, 3, 0]);
const calls = readFileSync(join(tmp, "calls.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
const arm = calls.filter((c) => !c.a.includes("--json-schema"));
assert.equal(arm[0].text.trim(), readFileSync(join(v1, "prompt.md"), "utf8").trim(), "no hint added to the prompt");
assert.ok(arm[1].a.includes("sid-1"));
// Connectors make the CLI tell the arm "This session is non-interactive": then it won't ask.
assert.ok(arm.every((c) => c.a.includes("--strict-mcp-config")));
assert.ok(!readdirSync(join(out, "v1-due-dates-A-1")).some((f) => f.startsWith(".bench")), "hidden tests must not reach the arm's folder");
assert.equal(JSON.parse(readFileSync(join(out, "v1-due-dates-A-1.talk.json"), "utf8")).length, 3);

// Arm R gets the review line and nothing of asdlc; arm A gets no rules; asdlc is not told twice.
const dryRun = spawnSync("node", [join(bench, "run.mjs"), "--dry", "--tasks", "v1-due-dates", "--arms", "A,R,B", "--out", join(tmp, "dry")], { encoding: "utf8" });
assert.equal(dryRun.status, 0, dryRun.stderr);
const dryDir = join(tmp, "dry", readdirSync(join(tmp, "dry"))[0]);
const rules = (a) => { try { return readFileSync(join(dryDir, `v1-due-dates-${a}-1`, "CLAUDE.md"), "utf8"); } catch { return null; } };
assert.equal(rules("A"), null);
assert.match(rules("R"), /\/code-review` at medium effort/);
assert.doesNotMatch(rules("R"), /asdlc|plan/i);
assert.doesNotMatch(rules("B"), /Before you tell me a feature is finished/);

console.log("bench conversation tests passed");
