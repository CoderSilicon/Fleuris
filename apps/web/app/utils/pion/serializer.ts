// PION serializer: converts internal data (plain JS values) to PION text.
// Deterministic output: 4-space indents, one element per line, stable key
// order (insertion order of the input object).

import { isScalar } from "./parser.ts";
import type { PionValue } from "./parser.ts";

export class PionSerializeError extends Error {
  constructor(message: string) {
    super(`PION serialization error: ${message}`);
    this.name = "PionSerializeError";
  }
}

function escapeString(s: string): string {
  return (
    '"' +
    s
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\n/g, "\\n")
      .replace(/\t/g, "\\t")
      .replace(/\r/g, "\\r")
      .replace(/\0/g, "\\0") +
    '"'
  );
}

export function serializeScalar(v: string | number | boolean | null): string {
  if (v === null) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) {
      throw new PionSerializeError(`Cannot serialize non-finite number ${v}`);
    }
    return String(v);
  }
  if (typeof v === "string") return escapeString(v);
  throw new PionSerializeError(`Cannot serialize value of type ${typeof v}`);
}

function isPlainObject(v: PionValue): v is { [key: string]: PionValue } {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

function checkKey(key: string): void {
  if (!IDENT_RE.test(key)) {
    throw new PionSerializeError(
      `Key '${key}' is not a valid PION identifier. Keys must match [A-Za-z_][A-Za-z0-9_]*.`,
    );
  }
}

// `undefined` means "absent": object entries with undefined values are
// skipped entirely so callers can mark optional fields without emitting
// invalid PION. Lists have no absent-element concept, so undefined items
// still fail inside serializeScalar.
function definedEntries(obj: { [key: string]: PionValue }) {
  return Object.entries(obj).filter(([, value]) => value !== undefined);
}

// Emit `key = scalar`, `key = EmptyObject/EmptyList`, or `key:` + nested block.
// `spaces` is the column (0-based) where the key starts.
function writeEntry(
  pad: string,
  key: string,
  value: PionValue,
  spaces: number,
  out: string[],
): void {
  if (value === undefined) return;
  checkKey(key);
  if (isScalar(value)) {
    out.push(`${pad}${key} = ${serializeScalar(value)}`);
    return;
  }
  if (isPlainObject(value)) {
    if (definedEntries(value).length === 0) {
      out.push(`${pad}${key} = EmptyObject`);
      return;
    }
    out.push(`${pad}${key}:`);
    writeMapping(value, spaces + 4, out);
    return;
  }
  if (value.length === 0) {
    out.push(`${pad}${key} = EmptyList`);
    return;
  }
  out.push(`${pad}${key}:`);
  writeList(value, spaces + 4, out);
}

// Mapping entries whose keys start at column `spaces`.
function writeMapping(obj: { [key: string]: PionValue }, spaces: number, out: string[]): void {
  const pad = " ".repeat(spaces);
  for (const [key, value] of definedEntries(obj)) {
    writeEntry(pad, key, value, spaces, out);
  }
}

// List items whose `-` markers start at column `spaces`.
function writeList(list: PionValue[], spaces: number, out: string[]): void {
  const pad = " ".repeat(spaces);
  for (const item of list) {
    if (isScalar(item)) {
      out.push(`${pad}- ${serializeScalar(item)}`);
      continue;
    }
    if (Array.isArray(item)) {
      if (item.length === 0) {
        out.push(`${pad}- EmptyList`);
      } else {
        out.push(`${pad}-`);
        writeList(item, spaces + 4, out);
      }
      continue;
    }
    // Object item: first entry rides on the dash line; remaining entries
    // align under it (dash column + 2).
    const entries = definedEntries(item);
    if (entries.length === 0) {
      out.push(`${pad}- EmptyObject`);
      continue;
    }
    const [firstKey, firstVal] = entries[0]!;
    checkKey(firstKey);
    const contentPad = pad + "  ";
    const contentSpaces = spaces + 2;
    if (isScalar(firstVal)) {
      out.push(`${pad}- ${firstKey} = ${serializeScalar(firstVal)}`);
    } else if (isPlainObject(firstVal)) {
      if (definedEntries(firstVal).length === 0) {
        out.push(`${pad}- ${firstKey} = EmptyObject`);
      } else {
        out.push(`${pad}- ${firstKey}:`);
        writeMapping(firstVal, contentSpaces + 4, out);
      }
    } else if (firstVal.length === 0) {
      out.push(`${pad}- ${firstKey} = EmptyList`);
    } else {
      out.push(`${pad}- ${firstKey}:`);
      writeList(firstVal, contentSpaces + 4, out);
    }
    const rest: { [key: string]: PionValue } = {};
    for (const [k, v] of entries.slice(1)) rest[k] = v;
    writeMapping(rest, contentSpaces, out);
  }
}

export function serialize(data: PionValue): string {
  const out: string[] = [];
  if (Array.isArray(data)) {
    writeList(data, 0, out);
  } else if (isPlainObject(data)) {
    writeMapping(data, 0, out);
  } else {
    throw new PionSerializeError("Top-level value must be an object or list");
  }
  return out.join("\n") + "\n";
}
