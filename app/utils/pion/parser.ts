// PION parser: builds nested JS objects/arrays from lexed lines.
// Internal data model: plain JS values — object, array, string, number,
// boolean, null. Key order is preserved via object insertion order.

import { lex, PionError } from "./lexer.ts";
import type { SourceLine, Token } from "./lexer.ts";

export type PionValue =
  | string
  | number
  | boolean
  | null
  | PionValue[]
  | { [key: string]: PionValue };

export function isScalar(v: PionValue): v is string | number | boolean | null {
  return v === null || typeof v !== "object";
}

function err(line: SourceLine, message: string, type = "ParseError"): never {
  const col = line.tokens[0]?.column ?? 1;
  throw new PionError(type, message, line.number, col, line.raw);
}

function describe(t: Token): string {
  return t.type === "IDENT" ? `identifier '${t.value}'` : `'${t.value}'`;
}

// Parse a single value from a token sequence (the part after `=` or `:` or `-`).
function parseScalar(tokens: Token[], line: SourceLine): PionValue {
  if (tokens.length !== 1) {
    err(line, `Expected a single value, got ${tokens.length} tokens`);
  }
  const t = tokens[0];
  switch (t?.type) {
    case "STRING":
      return t.value;
    case "INT":
      return parseInt(t.value, 10);
    case "FLOAT":
      return parseFloat(t.value);
    case "BOOL":
      return t.value === "True";
    case "NONE":
      return null;
    case "EMPTY_OBJECT":
      return {};
    case "EMPTY_LIST":
      return [];
    default:
      err(line, `Invalid value ${describe(t)}. Strings must be double-quoted.`);
  }
}

interface Parser {
  lines: SourceLine[];
  pos: number;
}

function peek(p: Parser): SourceLine | undefined {
  return p.lines[p.pos];
}

// Parse a mapping block whose entries all sit at `indent`.
function parseMapping(p: Parser, indent: number): { [key: string]: PionValue } {
  const obj: { [key: string]: PionValue } = {};
  while (p.pos < p.lines.length) {
    const line = p.lines[p.pos];
    if (line.indent !== indent) break;
    if (line.tokens[0]?.type === "DASH") break; // belongs to enclosing list context

    const keyTok = line.tokens[0];
    if (keyTok.type !== "IDENT") {
      err(line, `Expected a property name, got ${describe(keyTok)}`);
    }
    const sep = line.tokens[1];
    if (!sep || (sep.type !== "EQUALS" && sep.type !== "COLON")) {
      err(line, `Expected '=' or ':' after key '${keyTok.value}'`);
    }
    if (Object.prototype.hasOwnProperty.call(obj, keyTok.value)) {
      err(line, `Duplicate key '${keyTok.value}'`, "ValidationError");
    }

    const rest = line.tokens.slice(2);

    if (sep.type === "EQUALS") {
      if (rest.length === 0) {
        err(line, `Missing value for key '${keyTok.value}'`);
      }
      obj[keyTok.value] = parseScalar(rest, line);
      p.pos++;
      continue;
    }

    // COLON: either an inline scalar or a nested block on following lines.
    if (rest.length > 0) {
      obj[keyTok.value] = parseScalar(rest, line);
      p.pos++;
      continue;
    }

    p.pos++;
    const next = peek(p);
    if (!next || next.indent <= indent) {
      err(line, `Key '${keyTok.value}:' expects an indented block or a value`);
    }
    // Deeper indent must be exactly one level (4 spaces) beyond parent,
    // unless the child is a list-item continuation which is handled in lists.
    if (next.indent !== indent + 4) {
      throw new PionError(
        "IndentationError",
        `Expected indent of ${indent + 4} for nested block, got ${next.indent}`,
        next.number,
        1,
        next.raw,
      );
    }
    obj[keyTok.value] = parseBlock(p, next.indent);
  }
  return obj;
}

// Parse a list block whose `-` markers all sit at `indent`.
function parseList(p: Parser, indent: number): PionValue[] {
  const list: PionValue[] = [];
  while (p.pos < p.lines.length) {
    const line = p.lines[p.pos];
    if (line.indent !== indent || line.tokens[0]?.type !== "DASH") break;

    const rest = line.tokens.slice(1);

    if (rest.length === 0) {
      // Bare `-`: the item is a nested block on following deeper lines.
      p.pos++;
      const next = peek(p);
      if (!next || next.indent <= indent) {
        err(line, "List item '-' expects an indented block");
      }
      list.push(parseBlock(p, next.indent));
      continue;
    }

    if (rest[0].type === "DASH") {
      // `- - x`: nested list starting inline. Rewrite the line as a nested
      // list line at a deeper indent and continue.
      const nestedIndent = indent + 4;
      const nestedLine: SourceLine = {
        ...line,
        indent: nestedIndent,
        tokens: rest,
      };
      p.lines[p.pos] = nestedLine;
      p.pos++;
      // Merge following lines that belong to the nested list: they must be
      // indented deeper than `indent`. parseBlock handles them as long as
      // their indents are consistent — but continuation of the *outer* list
      // sits at `indent`, so the nested block ends there naturally.
      list.push(parseBlock(p, nestedIndent));
      continue;
    }

    if (rest[0].type === "IDENT") {
      // Object item: `- key = value` with continuation lines aligned at the
      // column where the first key starts.
      const contentCol = line.tokens[1].column - 1; // 0-based indent of content
      const contentIndent = contentCol;
      // Continuation lines must be indented to contentIndent and are normal
      // mapping lines. Rewrite the first line as a mapping line.
      p.lines[p.pos] = {
        ...line,
        indent: contentIndent,
        tokens: rest,
      };
      list.push(parseMapping(p, contentIndent));
      continue;
    }

    // Scalar item.
    list.push(parseScalar(rest, line));
    p.pos++;
  }
  return list;
}

function parseBlock(p: Parser, indent: number): PionValue {
  const line = p.lines[p.pos];
  if (!line || line.indent !== indent) {
    throw new PionError("ParseError", "Expected block", line?.number ?? 0, 1, line?.raw ?? "");
  }
  if (line.tokens[0]?.type === "DASH") {
    return parseList(p, indent);
  }
  return parseMapping(p, indent);
}

export function parse(source: string): PionValue {
  const lines = lex(source);
  if (lines.length === 0) return {};
  const p: Parser = { lines, pos: 0 };
  const result = parseBlock(p, lines[0].indent);
  if (p.pos < lines.length) {
    const line = lines[p.pos];
    throw new PionError(
      "ParseError",
      `Unexpected indentation: line has indent ${line.indent}, expected ${lines[0].indent}`,
      line.number,
      1,
      line.raw,
    );
  }
  return result;
}
