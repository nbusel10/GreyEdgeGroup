#!/usr/bin/env node
/**
 * Regression gate: standalone IndexNow workflow must never deploy site content.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const workflowPath = resolve(process.cwd(), ".github/workflows/indexnow.yml");
const workflow = readFileSync(workflowPath, "utf8");
const activeLines = workflow
  .split("\n")
  .filter((line) => !line.trim().startsWith("#"))
  .join("\n");

const failures = [];

const forbidden = [
  { pattern: /uses:\s*SamKirkland\/FTP-Deploy-Action/i, message: "must not use SamKirkland/FTP-Deploy-Action" },
  { pattern: /local-dir:/i, message: "must not use FTP-Deploy-Action local-dir (full-tree sync)" },
  { pattern: /npm run build/i, message: "must not run npm run build" },
  { pattern: /pnpm build/i, message: "must not run pnpm build" },
  { pattern: /build:site/i, message: "must not run build:site" },
  { pattern: /build:static/i, message: "must not run build:static" },
  { pattern: /render-public/i, message: "must not run render-public" },
];

for (const rule of forbidden) {
  if (rule.pattern.test(activeLines)) {
    failures.push(rule.message);
  }
}

const required = [
  { pattern: /--live/, message: "must pass --live to indexnow.mjs" },
  {
    pattern: /curl\s+.*-T|ftp-put-one-file\.sh/,
    message: "must upload manifest via curl -T or scripts/ftp-put-one-file.sh",
  },
];

for (const rule of required) {
  if (!rule.pattern.test(workflow)) {
    failures.push(rule.message);
  }
}

if (failures.length) {
  console.error(`Standalone IndexNow safety check FAILED for ${workflowPath}:`);
  for (const item of failures) console.error(`  - ${item}`);
  process.exit(1);
}

console.log(`Standalone IndexNow safety check passed: ${workflowPath}`);