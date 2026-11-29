// Buku Kas v3 (goals: Tujuan Menabung) — entry program for
// best-household-budget-site-20261126-1457. Node 22, standard library only.
//
// The program hands in three things: the static site in app/ beside this
// file (plain files a browser opens at app/index.html — ES modules, CSS, no
// build step, nothing loaded over the network), the screenshots in
// screenshots/, and the dossier the vendored make.fun library writes from
// them. vendor/makefun-frontend.ts is untouched: the scorer requires
// dossier.json to be byte for byte what its own copy of the library writes.
//
// Paths resolve from this file's own directory (import.meta.dirname), never
// from the working directory, so the program runs from anywhere — including
// the grader's `node /bot/main.ts` with CWD=/. The output directory is
// /output, or MAKEFUN_OUTPUT_DIR outside the grader:
// `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
//
// The output directory itself belongs to the harness: the program never
// removes it, never recreates it, and never chmods it (a chmod of a
// directory the program does not own fails the run with EPERM, and removing
// a directory needs write access on its parent, which the program may not
// have). It only empties the directory's *contents*, then copies into it.
// Files the program creates are readable by everyone under the default
// umask; process.umask(0o022) keeps that explicit.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The scorer's own caps (competition.yaml gate): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse — more than
// 3 screenshots here (the parent's cap for this entry, tighter than the
// gate's 4) or one over 256 KiB; more than 993 files and directories in
// app/ or 16 MiB of app files. Passing the same caps here means a local run
// fails exactly where the grader would, instead of passing locally and
// failing there.
const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 3, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const REQUIRED_APP_FILES = ["index.html", "main.js", "data.js", "style.css"];

class Handover {
  readonly #root: string;
  readonly #out: string;

  constructor() {
    process.umask(0o022);
    this.#root = resolve(import.meta.dirname);
    this.#out = process.env.MAKEFUN_OUTPUT_DIR
      ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
      : "/output";
  }

  // Empty the output directory's contents, leaving the directory itself
  // (and its ownership and mode) exactly as the harness made it.
  #emptyOutput(): void {
    mkdirSync(this.#out, { recursive: true });
    for (const name of readdirSync(this.#out)) {
      rmSync(join(this.#out, name), { recursive: true, force: true });
    }
  }

  #assertSiteFiles(): void {
    for (const name of REQUIRED_APP_FILES) {
      const path = join(this.#root, "app", name);
      if (!existsSync(path) || !statSync(path).isFile()) {
        throw new Error(`missing required site file: app/${name}`);
      }
    }
  }

  #copySite(): void {
    cpSync(join(this.#root, "app"), join(this.#out, "app"), { recursive: true });
    const shots = join(this.#root, "screenshots");
    if (existsSync(shots)) {
      cpSync(shots, join(this.#out, "screenshots"), { recursive: true });
    }
  }

  #writeDossier(): number {
    const bytes = buildDossier(this.#out, GATE_CAPS);
    writeFileSync(join(this.#out, "dossier.json"), bytes);
    return Buffer.byteLength(bytes);
  }

  #shotCount(): number {
    const dir = join(this.#out, "screenshots");
    return existsSync(dir) ? readdirSync(dir).length : 0;
  }

  // The output directory must hold exactly what the entry hands in — no
  // leftovers from an earlier run, no extra files.
  #assertInventory(): void {
    const expected = new Set(["app", "screenshots", "dossier.json"]);
    for (const name of readdirSync(this.#out)) {
      if (!expected.has(name)) {
        throw new Error(`unexpected file in output: ${name}`);
      }
    }
  }

  run(): void {
    this.#assertSiteFiles();
    this.#emptyOutput();
    this.#copySite();
    const dossierBytes = this.#writeDossier();
    this.#assertInventory();
    console.log(
      `Buku Kas v3: wrote ${join(this.#out, "dossier.json")} ` +
        `(${dossierBytes} bytes, ${this.#shotCount()} screenshots)`,
    );
  }
}

new Handover().run();
