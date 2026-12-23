#!/usr/bin/env node
// Acceptance tests for the plan confirmation stop (confirm-plan-20261223.md in docs/plans or docs/completed).
// They pin the wording only; whether Claude obeys it is measured by bench/run.mjs, task v1-due-dates.
// Run: node scripts/test-confirm-plan.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("../rules/dev-workflow.md", import.meta.url), "utf8");
const step = (n) => workflow.split(new RegExp(`^\\*\\*${n}\\. `, "m"))[1]?.split(/^\*\*\d\. /m)[0] ?? "";
const two = step(2);

// 1. Nothing says a Feature can start without a yes.
assert.doesNotMatch(workflow, /Only Epic needs a yes/i, "sizing no longer says only Epic needs a yes");
assert.match(workflow.split("**On-demand skills.**")[0], /Feature's plan needs[^.]*step 2/, "sizing points to the Feature's yes");

// 2. Step 2 is an explicit stop, before the branch, tests and code.
assert.match(two, /end your turn/i, "step 2 ends the turn");
assert.match(two, /assumptions most likely to be wrong/i, "riskiest assumptions lead");
assert.match(two, /acceptance criteria/i, "the criteria are shown");
assert.match(two, /no code, tests or branch/i, "nothing is built before the answer");
assert.match(two, /plan file is not a yes/i, "saving the plan is not approval");
assert.ok(two.search(/end your turn/i) < two.search(/create a feature branch/i), "the stop comes before the branch");

// 3. A correction is a yes unless it changes the scope; three cases go ahead without one.
assert.match(two, /only correct the plan[^.]*counts as a yes[^.]*scope/i, "corrections count as a yes");
assert.match(two, /already approved/i, "exception: approved plan");
assert.match(two, /skip/i, "exception: told to skip");
assert.match(two, /nobody will reply/i, "exception: unattended");

// 4. A saved plan only counts as approved, in a later session, if it records the yes.
assert.match(step(1), /matches the task and records their yes/i, "an unapproved saved plan is not resumed");
assert.match(two, /yes, record it in the plan file/i, "the yes is recorded");

console.log("confirm-plan tests OK");
