// Bidirectional PION ↔ JSON conversion.

import { parse } from "./parser.ts";
import type { PionValue } from "./parser.ts";
import { serialize } from "./serializer.ts";

// PION source -> internal data -> JSON string
export function pionToJson(source: string, space = 2): string {
  return JSON.stringify(parse(source), null, space);
}

// JSON string -> internal data -> PION source
export function jsonToPion(json: string): string {
  return serialize(JSON.parse(json) as PionValue);
}

// PION source -> internal data -> PION source (normalize/validate round-trip)
export function pionToPion(source: string): string {
  return serialize(parse(source));
}
