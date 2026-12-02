// Fails when a copied version string differs from package.json, the source of truth.
// `npm version <patch|minor|major> --ignore-scripts=false` keeps them all in sync.
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const expected = JSON.parse(read("package.json")).version;
const copies = [
  {
    path: "src/version.mjs",
    pattern: /^export const version = "([^"]+)";$/m,
    fix: "npx genversion -des src/version.mjs",
  },
  {
    path: "src-tauri/Cargo.toml",
    pattern: /^version\s*=\s*"([^"]+)"/m,
    fix: `cargo set-version ${expected} --manifest-path src-tauri/Cargo.toml`,
  },
];

let failed = false;
for (const { path, pattern, fix } of copies) {
  const actual = read(path).match(pattern)?.[1];
  if (actual !== expected) {
    failed = true;
    console.error(`${path} has version ${actual ?? "(not found)"}, but package.json has ${expected}. Fix: ${fix}`);
  }
}

if (failed) {
  console.error("Bump versions with `npm version <patch|minor|major> --ignore-scripts=false`.");
  process.exit(1);
}
