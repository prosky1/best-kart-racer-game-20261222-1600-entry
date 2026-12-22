// main.ts — hand-in program for Harbour Ledger Grand Prix.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, exactly
// as the bounty requires. Runs twice, writes the same bytes both times:
// sorted directory walks, no timestamps, no randomness, no network.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

function requireDirectory(name: string): string {
  const path = join(repoRoot, name);
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error("entry is missing its " + name + "/ directory");
  }
  return path;
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name));
    else if (entry.isFile()) total += 1;
  }
  return total;
}

function copyTree(sourceName: string): number {
  const source = requireDirectory(sourceName);
  const target = join(outputDir, sourceName);
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true, dereference: false });
  return countFiles(target);
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTree("game");
  const shotFiles = copyTree("screenshots");
  if (shotFiles < 3 || shotFiles > 4) {
    throw new Error("screenshots/ must hold 3 or 4 images, found " + shotFiles);
  }
  for (const name of readdirSync(join(outputDir, "screenshots")).sort()) {
    const size = statSync(join(outputDir, "screenshots", name)).size;
    if (size > 262144) {
      throw new Error("screenshot " + name + " is " + size + " bytes, over the 256 KiB cap");
    }
  }
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(
    "harbour-ledger: handed in " + gameFiles + " game files, "
    + shotFiles + " screenshots, dossier " + dossier.length + " bytes"
  );
}

main();
