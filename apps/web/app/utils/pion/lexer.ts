// PION lexer: turns source text into per-line token lists.
// Indentation is handled by the parser via each line's leading-space count.

export class PionError extends Error {
  type: string;
  line: number;
  column: number;
  sourceLine: string;

  constructor(
    type: string,
    message: string,
    line: number,
    column: number = 1,
    sourceLine: string = "",
  ) {
    super(`PION ${type} at ${line}:${column}: ${message}`);
    this.name = "PionError";
    this.type = type;
    this.line = line;
    this.column = column;
    this.sourceLine = sourceLine;
  }
}

export type TokenType =
  | "IDENT"
  | "STRING"
  | "INT"
  | "FLOAT"
  | "BOOL"
  | "NONE"
  | "EMPTY_OBJECT"
  | "EMPTY_LIST"
  | "EQUALS"
  | "COLON"
  | "DASH";

export interface Token {
  type: TokenType;
  value: string; // raw source text
  column: number; // 1-based column of token start
}

export interface SourceLine {
  number: number; // 1-based line number
  indent: number; // number of leading spaces
  tokens: Token[];
  raw: string;
}

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*/;
const NUMBER_RE = /^-?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?/;

function stripComment(line: string): string {
  let inString = false;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === "#") {
      return line.slice(0, i);
    }
  }
  return line;
}

export function lexLine(raw: string, lineNumber: number): SourceLine | null {
  const noComment = stripComment(raw).replace(/\s+$/, "");
  const indentMatch = noComment.match(/^ */);
  const indent = indentMatch ? indentMatch[0].length : 0;

  // Tabs anywhere in leading whitespace are prohibited.
  const leading = raw.match(/^[\t ]*/)?.[0] ?? "";
  if (leading.includes("\t")) {
    throw new PionError(
      "IndentationError",
      "Tabs are prohibited for indentation",
      lineNumber,
      leading.indexOf("\t") + 1,
      raw,
    );
  }

  const rest = noComment.slice(indent);
  if (rest.trim() === "") return null;

  const tokens: Token[] = [];
  let i = 0;
  const s = rest;
  while (i < s.length) {
    const ch = s[i];
    if (ch === " " || ch === "\t") {
      i++;
      continue;
    }
    const column = indent + i + 1;

    if (ch === '"') {
      // String literal
      let j = i + 1;
      let value = "";
      let closed = false;
      while (j < s.length) {
        const c = s[j];
        if (c === "\\") {
          if (j + 1 >= s.length) break;
          const esc = s[j + 1];
          switch (esc) {
            case '"':
              value += '"';
              break;
            case "\\":
              value += "\\";
              break;
            case "n":
              value += "\n";
              break;
            case "t":
              value += "\t";
              break;
            case "r":
              value += "\r";
              break;
            case "0":
              value += "\0";
              break;
            case "u": {
              const hex = s.slice(j + 2, j + 6);
              if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
                throw new PionError(
                  "LexError",
                  "Invalid unicode escape in string",
                  lineNumber,
                  column,
                  raw,
                );
              }
              value += String.fromCharCode(parseInt(hex, 16));
              j += 4;
              break;
            }
            default:
              throw new PionError(
                "LexError",
                `Invalid escape sequence \\${esc}`,
                lineNumber,
                column + (j - i),
                raw,
              );
          }
          j += 2;
          continue;
        }
        if (c === '"') {
          closed = true;
          j++;
          break;
        }
        value += c;
        j++;
      }
      if (!closed) {
        throw new PionError(
          "LexError",
          "Unterminated string literal",
          lineNumber,
          column,
          raw,
        );
      }
      tokens.push({ type: "STRING", value, column });
      i = j;
      continue;
    }

    if (ch === "=") {
      tokens.push({ type: "EQUALS", value: "=", column });
      i++;
      continue;
    }
    if (ch === ":") {
      tokens.push({ type: "COLON", value: ":", column });
      i++;
      continue;
    }
    if (ch === "-") {
      // A dash is a list marker only at token position 0 of the line;
      // elsewhere it may start a negative number.
      if (tokens.length === 0) {
        tokens.push({ type: "DASH", value: "-", column });
        i++;
        continue;
      }
    }

    const numMatch = s.slice(i).match(NUMBER_RE);
    if (numMatch && (ch === "-" || /\d/.test(ch) || ch === ".")) {
      const text = numMatch[0];
      // Avoid treating ".5" inside "1.5" incorrectly — regex is anchored so fine.
      const isFloat = /[.eE]/.test(text);
      tokens.push({ type: isFloat ? "FLOAT" : "INT", value: text, column });
      i += text.length;
      continue;
    }

    const identMatch = s.slice(i).match(IDENT_RE);
    if (identMatch) {
      const text = identMatch[0];
      let type: TokenType = "IDENT";
      if (text === "True" || text === "False") type = "BOOL";
      else if (text === "None") type = "NONE";
      else if (text === "EmptyObject") type = "EMPTY_OBJECT";
      else if (text === "EmptyList") type = "EMPTY_LIST";
      tokens.push({ type, value: text, column });
      i += text.length;
      continue;
    }

    throw new PionError(
      "LexError",
      `Unexpected character '${ch}'`,
      lineNumber,
      column,
      raw,
    );
  }

  return { number: lineNumber, indent, tokens, raw };
}

export function lex(source: string): SourceLine[] {
  const lines: string[] = source.replace(/\r\n/g, "\n").split("\n");
  const result: SourceLine[] = [];
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lexLine(lines[idx], idx + 1);
    if (line) result.push(line);
  }
  return result;
}
