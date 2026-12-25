#!/usr/bin/env node
// PION command-line utility.
//
// Usage:
//   node pion/cli.ts <file.pion>                 # PION -> JSON (stdout)
//   node pion/cli.ts <file.json> --to-pion       # JSON -> PION (stdout)
//   node pion/cli.ts <file.pion> --check         # validate only
//   cat config.pion | node pion/cli.ts -         # read from stdin
//   node pion/cli.ts --help

import { readFileSync } from "node:fs";
import { pionToJson, jsonToPion } from "./json.ts";
import { parse } from "./parser.ts";
import { PionError } from "./lexer.ts";

function usage(): never {
  console.log(`PION — Pythonic Indent Object Notation

Usage:
  node pion/cli.ts <file.pion>              convert PION to JSON
  node pion/cli.ts <file.json> --to-pion   convert JSON to PION
  node pion/cli.ts <file.pion> --check     validate PION syntax
  node pion/cli.ts -                       read PION from stdin
  node pion/cli.ts --help                  show this help
`);
  process.exit(0);
}

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h") || args.length === 0)
  usage();

const toPion = args.includes("--to-pion");
const check = args.includes("--check");
const file = args.find((a) => !a.startsWith("--"));

if (!file) {
  console.error("error: no input file given (use - for stdin)");
  process.exit(2);
}

let source: string;
try {
  source = file === "-" ? readFileSync(0, "utf8") : readFileSync(file, "utf8");
} catch (e) {
  console.error(`error: cannot read '${file}': ${(e as Error).message}`);
  process.exit(2);
}

try {
  if (check) {
    parse(source);
    console.error(`OK: ${file} is valid PION`);
  } else if (toPion) {
    process.stdout.write(jsonToPion(source));
  } else {
    process.stdout.write(pionToJson(source) + "\n");
  }
} catch (e) {
  if (e instanceof PionError) {
    console.error(e.message);
    if (e.sourceLine) {
      const lines = e.sourceLine ? [e.sourceLine] : [];
      console.error(`    ${lines[0]}`);
      console.error(`    ${" ".repeat(Math.max(0, e.column - 1))}^`);
    }
  } else {
    console.error(`error: ${(e as Error).message}`);
  }
  process.exit(1);
}
