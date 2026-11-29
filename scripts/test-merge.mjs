#!/usr/bin/env node
// Test for merge.mjs. Run: node scripts/test-merge.mjs
import assert from "node:assert";
import { mergeBlock, removeBlock } from "./merge.mjs";

const count = (t, id) => (t.match(new RegExp(`asdlc:${id} START`, "g")) || []).length;

// create from empty
let t = mergeBlock("", "a", "Alpha body");
assert(t.includes("<!-- asdlc:a START -->"), "creates block");
assert(t.includes("Alpha body"));

// idempotent: same insert twice → still one block
t = mergeBlock(t, "a", "Alpha body");
assert.strictEqual(count(t, "a"), 1, "re-insert must not duplicate");

// second block appends, both present, first intact
t = mergeBlock(t, "b", "Beta body");
assert.strictEqual(count(t, "a"), 1);
assert.strictEqual(count(t, "b"), 1);

// update in place: new content replaces, no duplicate, order kept
t = mergeBlock(t, "a", "Alpha v2");
assert.strictEqual(count(t, "a"), 1, "update must replace, not append");
assert(t.includes("Alpha v2") && !t.includes("Alpha body"), "content replaced");
assert(t.indexOf("asdlc:a") < t.indexOf("asdlc:b"), "order preserved");

// append into a file with pre-existing unmanaged content, leaving it intact
let doc = "# My project\n\nSome notes.\n";
doc = mergeBlock(doc, "a", "Alpha");
assert(doc.startsWith("# My project"), "unmanaged content preserved");
assert(doc.includes("asdlc:a START"));

// remove: block gone, surrounding content intact
doc = mergeBlock(doc, "b", "Beta");
doc = removeBlock(doc, "a");
assert.strictEqual(count(doc, "a"), 0, "removed");
assert.strictEqual(count(doc, "b"), 1, "sibling intact");
assert(doc.startsWith("# My project"), "unmanaged content still intact after remove");

console.log("merge tests passed: create, idempotent, append, update-in-place, remove");
