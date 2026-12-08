#!/usr/bin/env node
// Checks that relative links in tracked Markdown files point to files that exist.
// Usage: node scripts/check-doc-links.mjs   (exit code 1 when a link is broken)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

// Frozen history keeps the paths that were true when it was written.
const SKIPPED_PREFIXES = ["docs/history/", "docs/thesis/thesis.md", "node_modules/", ".claude/skills/"];
const LINK = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

const trackedMarkdown = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "*.md"], { encoding: "utf8" })
  .split("\n")
  .filter((file) => file && !SKIPPED_PREFIXES.some((prefix) => file.startsWith(prefix)) && existsSync(file));

function isExternal(target) {
  return /^<?(https?:|mailto:|tel:|#)/.test(target);
}

function stripCodeBlocks(text) {
  return text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
}

const broken = [];
for (const file of trackedMarkdown) {
  const text = stripCodeBlocks(readFileSync(file, "utf8"));
  for (const [, rawTarget] of text.matchAll(LINK)) {
    if (isExternal(rawTarget)) continue;
    const path = decodeURIComponent(rawTarget.split("#")[0]);
    if (!path) continue;
    const resolved = normalize(path.startsWith("/") ? path.slice(1) : join(dirname(file), path));
    if (!existsSync(resolved)) broken.push(`${file}: ${rawTarget}`);
  }
}

if (broken.length > 0) {
  console.error(`Broken links (${broken.length}):\n${broken.join("\n")}`);
  process.exit(1);
}
console.log(`Checked ${trackedMarkdown.length} Markdown files: no broken relative links.`);
