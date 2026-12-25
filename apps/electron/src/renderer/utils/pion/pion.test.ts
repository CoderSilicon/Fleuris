import { test } from "node:test";
import assert from "node:assert/strict";
import { parse } from "./parser.ts";
import { serialize } from "./serializer.ts";
import { pionToJson, jsonToPion, pionToPion } from "./json.ts";
import { PionError } from "./lexer.ts";

test("scalars", () => {
  const data = parse(`
name = "Grimoire"
version = 1
pi = 3.14
enabled = True
disabled = False
nothing = None
neg = -42
sci = 1.5e3
esc = "a\\"b\\\\c\\nd"
`);
  assert.deepEqual(data, {
    name: "Grimoire",
    version: 1,
    pi: 3.14,
    enabled: true,
    disabled: false,
    nothing: null,
    neg: -42,
    sci: 1500,
    esc: 'a"b\\c\nd',
  });
});

test("nested objects via colon", () => {
  const data = parse(`
project:
    name = "Grimoire"
    version = 1.0

    author:
        name = "CoderSilicon"
        anonymous = True
`);
  assert.deepEqual(data, {
    project: {
      name: "Grimoire",
      version: 1,
      author: { name: "CoderSilicon", anonymous: true },
    },
  });
});

test("simple list", () => {
  const data = parse(`
features:
    - "notes"
    - "quizzes"
    - "revision"
`);
  assert.deepEqual(data, { features: ["notes", "quizzes", "revision"] });
});

test("list of objects", () => {
  const data = parse(`
students:
    - name = "Alex"
      age = 16

    - name = "Sam"
      age = 17
`);
  assert.deepEqual(data, {
    students: [
      { name: "Alex", age: 16 },
      { name: "Sam", age: 17 },
    ],
  });
});

test("nested lists inside list objects", () => {
  const data = parse(`
groups:
    - name = "Developers"
      members:
          - "Alex"
          - "Sam"

    - name = "Designers"
      members:
          - "John"
          - "Emma"
`);
  assert.deepEqual(data, {
    groups: [
      { name: "Developers", members: ["Alex", "Sam"] },
      { name: "Designers", members: ["John", "Emma"] },
    ],
  });
});

test("comments and blank lines ignored", () => {
  const data = parse(`# top comment
application:
    name = "Grimoire" # trailing comment
    # inner comment
    version = 1
`);
  assert.deepEqual(data, { application: { name: "Grimoire", version: 1 } });
});

test("empty containers", () => {
  const data = parse(`
a = EmptyObject
b = EmptyList
c:
    d = EmptyObject
`);
  assert.deepEqual(data, { a: {}, b: [], c: { d: {} } });
});

test("list of lists via bare dash", () => {
  const data = parse(`
matrix:
    -
        - 1
        - 2
    -
        - 3
        - 4
`);
  assert.deepEqual(data, { matrix: [[1, 2], [3, 4]] });
});

test("full example document round-trips", () => {
  const src = `application:
    name = "Grimoire"
    version = 1.0
    active = True
    description = "An AI-powered study companion."

    author:
        name = "CoderSilicon"
        anonymous = True

    features:
        - "study"
        - "revision"
        - "quizzes"

    users:
        - username = "alex"
          age = 16
          permissions:
              - "read"
              - "write"

        - username = "sam"
          age = 17
          permissions:
              - "read"

    settings:
        dark_mode = True
        notifications = False
        language = "en"
`;
  const data = parse(src);
  const out = serialize(data);
  const data2 = parse(out);
  assert.deepEqual(data, data2);
});

test("pion -> json -> pion", () => {
  const src = `a = 1
b:
    c = "x"
    d:
        - 1
        - 2
`;
  const json = pionToJson(src);
  assert.deepEqual(JSON.parse(json), { a: 1, b: { c: "x", d: [1, 2] } });
  const back = jsonToPion(json);
  assert.deepEqual(parse(back), parse(src));
});

test("key order preserved", () => {
  const data = parse(`z = 1
a = 2
m = 3
`);
  assert.deepEqual(Object.keys(data as object), ["z", "a", "m"]);
});

// --- error cases ---

function expectError(src: string, typePart?: string) {
  assert.throws(() => parse(src), (e: unknown) => {
    assert.ok(e instanceof PionError, `expected PionError, got ${e}`);
    if (typePart) assert.ok(e.message.includes(typePart), e.message);
    return true;
  });
}

test("tabs rejected", () => {
  expectError("a:\n\tb = 1", "Tabs");
});

test("duplicate keys rejected", () => {
  expectError('a = 1\na = 2', "Duplicate key");
  expectError('o:\n    x = 1\n    x = 2', "Duplicate key");
});

test("missing value rejected", () => {
  expectError("a =", "Missing value");
  expectError("a", "Expected '=' or ':'");
});

test("unquoted strings rejected", () => {
  expectError("a = hello", "double-quoted");
});

test("bad booleans rejected", () => {
  expectError("a = true");
  expectError("a = TRUE");
});

test("unterminated string rejected", () => {
  expectError('a = "oops', "Unterminated");
});

test("bad indent rejected", () => {
  expectError("a:\n  b = 1", "indent");
  expectError("a = 1\n    b = 2", "Unexpected indentation");
});

test("colon with no block rejected", () => {
  expectError("a:\nb = 1", "indented block");
});

test("stray dash rejected", () => {
  expectError("a = 1\n- orphan", "Unexpected indentation");
});

test("empty input", () => {
  assert.deepEqual(parse(""), {});
  assert.deepEqual(parse("# only a comment\n"), {});
});

test("pionToPion normalizes", () => {
  const src = 'a=1\nb:{c="x"}\n';
  // note: 'b:{c=' is not valid pion; use real syntax instead
  void src;
  const out = pionToPion('a = 1\nb:\n    c = "x"\n');
  assert.equal(out, 'a = 1\nb:\n    c = "x"\n');
});

test("undefined object values are omitted", () => {
  const out = serialize({
    a: 1,
    skip: undefined,
    nested: { keep: "x", drop: undefined, empty: {} },
    items: [{ id: 1, maybe: undefined, v: "y" }],
  } as never);
  assert.equal(
    out,
    'a = 1\nnested:\n    keep = "x"\n    empty = EmptyObject\nitems:\n    - id = 1\n      v = "y"\n',
  );
  const back = parse(out);
  assert.deepEqual(back, {
    a: 1,
    nested: { keep: "x", empty: {} },
    items: [{ id: 1, v: "y" }],
  });
});

test("object containing only undefined serializes as EmptyObject", () => {
  const out = serialize({ a: { x: undefined } } as never);
  assert.equal(out, "a = EmptyObject\n");
});
