#!/usr/bin/env node
// Checks the web layer rules from docs/adr/0001 (#156). No dependencies.
//
//   app        -> anything
//   features/X -> features/X, shared, core     (never another feature)
//   shared     -> shared, core
//   core       -> core
//
// It also fails on import cycles. Known violations live in tools/layers-baseline.json
// while the migration removes them. The check fails on any edge that is not listed,
// and on a listed edge that is gone (so the baseline only ever shrinks).
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "web", "src");
const baselinePath = join(root, "tools", "layers-baseline.json");

function files(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".js") ? [p] : [];
  });
}
const rel = (p) => relative(src, p).split(sep).join("/");

/** "core", "shared", "app" or "features/<name>". */
function layer(file) {
  const parts = file.split("/");
  return parts[0] === "features" ? "features/" + parts[1] : parts[0];
}
function allowed(from, to) {
  const a = layer(from), b = layer(to);
  if (a === "app") return true;
  if (a === b) return true;
  if (a.startsWith("features/")) return b === "shared" || b === "core";
  if (a === "shared") return b === "core";
  return false; // core imports only core
}

const graph = new Map();
for (const f of files(src)) {
  const code = readFileSync(f, "utf8");
  const deps = [...code.matchAll(/^\s*import\s+(?:[^"']*?\s+from\s+)?["'](\.[^"']+)["']/gm)]
    .map((m) => rel(resolve(dirname(f), m[1].split("?")[0])));
  graph.set(rel(f), deps);
}

const found = [];
for (const [from, deps] of graph) for (const to of deps) if (!allowed(from, to)) found.push(`${from} -> ${to}`);

// cycles (depth-first search)
const state = new Map(), stack = [];
function visit(n) {
  state.set(n, 1); stack.push(n);
  for (const d of graph.get(n) || []) {
    if (state.get(d) === 1) found.push("cycle: " + stack.slice(stack.indexOf(d)).concat(d).join(" -> "));
    else if (!state.has(d)) visit(d);
  }
  stack.pop(); state.set(n, 2);
}
[...graph.keys()].sort().forEach((n) => { if (!state.has(n)) visit(n); });

const uniq = [...new Set(found)].sort();
if (process.argv.includes("--write-baseline")) {
  writeFileSync(baselinePath, JSON.stringify(uniq, null, 2) + "\n");
  console.log(`Baseline written: ${uniq.length} known violations.`);
  process.exit(0);
}
const baseline = new Set(JSON.parse(readFileSync(baselinePath, "utf8")));
const added = uniq.filter((v) => !baseline.has(v));
const fixed = [...baseline].filter((v) => !uniq.includes(v));
for (const v of added) console.error("Forbidden: " + v);
for (const v of fixed) console.error("Fixed, remove it from tools/layers-baseline.json: " + v);
if (added.length || fixed.length) process.exit(1);
console.log(`Layers OK: ${graph.size} modules, ${baseline.size} known violations left to remove.`);
