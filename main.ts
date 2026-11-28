// Buku Kas v2 (fix: multi-month) — entry program for
// best-household-budget-site-20261126-1457. Node 22, standard library only.
//
// What it hands in: the static site in app/ beside this file (plain files a
// browser opens at app/index.html — ES modules, CSS, no build step, nothing
// loaded over the network), the screenshots in screenshots/, and the dossier
// the vendored make.fun library writes from them. The library file
// vendor/makefun-frontend.ts is untouched: the scorer requires dossier.json
// to be byte for byte what its own copy of the library writes.
//
// How the entrypoint finds its files: every path resolves from this file's
// own directory (import.meta.dirname), never from the working directory, so
// it runs from anywhere — including the grader's `node /bot/main.ts` with
// CWD=/. The output directory is /output, or MAKEFUN_OUTPUT_DIR outside the
// grader: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
//
// No chmod anywhere in this file: the grader's /output belongs to its
// harness, and a chmod of a directory the program does not own fails the
// run (EPERM). Files the program creates here are readable by everyone
// under the default umask, and the copied files keep their repository modes.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse — more than
// 3 screenshots here (the parent's cap for this entry, tighter than the
// gate's 4) or one over 256 KiB; more than 993 files and directories in
// app/ or 16 MiB of app files. Passing the same caps here means a local run
// fails exactly where the grader would, instead of passing locally and
// failing there.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 3, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function entryRoot(): string {
  return resolve(import.meta.dirname);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR
    ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
    : "/output";
}

function copySite(root: string, out: string): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(root, "app"), join(out, "app"), { recursive: true });
  const shots = join(root, "screenshots");
  if (existsSync(shots)) {
    cpSync(shots, join(out, "screenshots"), { recursive: true });
  }
}

function writeDossier(out: string): number {
  const bytes = buildDossier(out, DOSSIER_CAPS);
  writeFileSync(join(out, "dossier.json"), bytes);
  return Buffer.byteLength(bytes);
}

function main(): void {
  const root = entryRoot();
  const out = outputDir();
  copySite(root, out);
  const dossierBytes = writeDossier(out);
  const shotCount = existsSync(join(out, "screenshots"))
    ? readdirSync(join(out, "screenshots")).length
    : 0;
  console.log(
    `Buku Kas v2: wrote ${join(out, "dossier.json")} (${dossierBytes} bytes, ${shotCount} screenshots)`,
  );
}

main();
