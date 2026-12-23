#!/usr/bin/env node
// Idempotent marked-block merge — the one deterministic step of a rule install.
// The agent makes the decisions (what, where, which file); this does the write.
//
//   node scripts/merge.mjs <targetFile> <id>            # insert/update; block content on stdin
//   node scripts/merge.mjs <targetFile> <id> --remove   # delete the block
//
// It wraps stdin in `<!-- asdlc:<id> START -->`…`END` markers (the single source of
// truth for the format), replaces an existing block in place, appends if absent, and
// creates the file if missing. --remove strips the block and leaves the rest intact;
// if there is no such block it says so and does not write.
import { readFileSync, writeFileSync, existsSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Credit that travels with every installed block (MIT asks copies to keep the notice).
export const SOURCE_LINE = "<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->";

export function mergeBlock(text, id, content) {
  const body = content.replaceAll(SOURCE_LINE, "").trim();
  const block = `<!-- asdlc:${id} START -->\n${SOURCE_LINE}\n${body}\n<!-- asdlc:${id} END -->`;
  const re = new RegExp(`<!-- asdlc:${id} START -->[\\s\\S]*?<!-- asdlc:${id} END -->`);
  if (re.test(text)) return text.replace(re, block);
  return text.trim() ? `${text.trimEnd()}\n\n${block}\n` : `${block}\n`;
}

export function removeBlock(text, id) {
  const re = new RegExp(`\\n*<!-- asdlc:${id} START -->[\\s\\S]*?<!-- asdlc:${id} END -->\\n*`);
  const m = re.exec(text);
  if (!m) return text; // no such block: leave the file exactly as it is
  const before = text.slice(0, m.index);
  const after = text.slice(m.index + m[0].length);
  // Close only the gap the block leaves: nothing at the start, one newline at the end,
  // a blank line between neighbours. The rest of the file is not touched.
  return before + (!before ? "" : !after ? "\n" : "\n\n") + after;
}

// --- CLI (skipped when imported by the test) ---
// Compared as real paths: a symlinked checkout or a path with spaces must still run.
const isMain = () => { try { return fileURLToPath(import.meta.url) === realpathSync(process.argv[1]); } catch { return false; } };
if (isMain()) {
  const [file, id, flag] = process.argv.slice(2);
  if (!file || !id) {
    console.error("usage: merge.mjs <targetFile> <id> [--remove]   (content on stdin)");
    process.exit(2);
  }
  const current = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (flag === "--remove") {
    if (!existsSync(file)) { console.error(`nothing to remove: ${file} does not exist`); process.exit(0); }
    const out = removeBlock(current, id);
    if (out === current) { console.log(`no asdlc:${id} block in ${file}`); process.exit(0); }
    writeFileSync(file, out);
    console.log(`removed asdlc:${id} from ${file}`);
  } else {
    const content = readFileSync(0, "utf8"); // stdin
    writeFileSync(file, mergeBlock(current, id, content));
    console.log(`merged asdlc:${id} into ${file}`);
  }
}
