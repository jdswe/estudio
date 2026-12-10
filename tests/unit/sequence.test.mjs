// Unit tests for the sequence-diagram model behind the visual editor (#102). Run: node --test tests/unit/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addMessage, addParticipant, codeOnlyLines, messageOrder, moveMessage, parseSequence, removeMessage, removeParticipant,
  unreadMessages, updateMessage, updateParticipant, writeSequence,
} from "../../web/src/core/sequence.js";

const TEMPLATE = "sequenceDiagram\n  actor U as Usuario\n  participant F as Frontend\n  participant A as API\n  participant DB as Base de datos\n  U->>F: Inicia sesión\n  F->>A: POST /login\n  A->>DB: SELECT usuario\n  DB-->>A: fila\n  A-->>F: 200 + token\n  F-->>U: Panel principal";
const parts = (m) => m.order.map((id) => [id, m.parts[id].label, m.parts[id].kind]);
const msgs = (m) => messageOrder(m).map((id) => { const g = m.msgs[id]; return [g.from, g.arrow, g.to, g.text]; });

test("not a sequence diagram gives null", () => {
  assert.equal(parseSequence("flowchart TD\nA-->B"), null);
  assert.equal(parseSequence(""), null);
});

test("reads the template the app ships and writes it back unchanged", () => {
  const m = parseSequence(TEMPLATE);
  assert.deepEqual(parts(m), [["U", "Usuario", "actor"], ["F", "Frontend", "participant"], ["A", "API", "participant"], ["DB", "Base de datos", "participant"]]);
  assert.deepEqual(msgs(m)[1], ["F", "->>", "A", "POST /login"]);
  assert.deepEqual(msgs(m)[3], ["DB", "-->>", "A", "fila"]);
  assert.equal(writeSequence(m), TEMPLATE);
  assert.equal(codeOnlyLines(m), 0);
});

test("every arrow, activation marks, implicit participants and colons in text", () => {
  const code = "sequenceDiagram\nA->>+B: a\nB-->>-A: b\nA-)C: c: d\nC--)A: e\nA-xB: f\nA--xB: g\nA->B: h\nA-->B: i\nA<<->>B: j\nA<<-->>B: k";
  const m = parseSequence(code);
  assert.deepEqual(parts(m), [["A", "A", "participant"], ["B", "B", "participant"], ["C", "C", "participant"]]);
  assert.deepEqual(msgs(m).map((x) => x[1]), ["->>", "-->>", "-)", "--)", "-x", "--x", "->", "-->", "<<->>", "<<-->>"]);
  assert.equal(m.msgs[1].act, "+");
  assert.equal(m.msgs[3].text, "c: d");
  assert.equal(writeSequence(m), code);
});

test("unsupported lines stay verbatim and in place", () => {
  const code = [
    "%%{init: {'theme':'base'}}%%", "sequenceDiagram", "  autonumber", "  title Login",
    "  participant A as Alice", "  participant B",
    "  loop Every minute", "    A->>B: ping", "  end",
    "  alt ok", "    B-->>A: pong", "  else fail", "    B--xA: timeout", "  end",
    "  Note right of B: thinks", "  activate A", "  deactivate A",
  ].join("\n");
  const m = parseSequence(code);
  assert.equal(codeOnlyLines(m), 10);
  assert.equal(unreadMessages(m), 0);
  addMessage(m, "A", "B", "bye", "-)");
  const out = writeSequence(m).split("\n");
  for (const l of code.split("\n")) assert.ok(out.includes(l), l);
  assert.equal(out.at(-1), "  A-)B: bye");
  // Messages inside blocks keep their indentation, so they stay inside the block.
  assert.ok(out.includes("    A->>B: ping"));
});

test("a message line the model can't read disables message matching", () => {
  const m = parseSequence("sequenceDiagram\nA->>B: ok\nA b->>B: spaced id");
  assert.equal(unreadMessages(m), 1);
});

test("edits: add, rename, change kind, message text/arrow/direction, move, delete", () => {
  const m = parseSequence("sequenceDiagram\n  A->>B: hi\n  B-->>A: hey");
  // Renaming an implicit participant declares all of them, in drawing order.
  updateParticipant(m, "B", { label: "Server; main" });
  assert.equal(writeSequence(m), "sequenceDiagram\n  participant A\n  participant B as Server#59; main\n  A->>B: hi\n  B-->>A: hey");
  assert.equal(parseSequence(writeSequence(m)).parts.B.label, "Server; main");
  const c = addParticipant(m, "Cache", "participant");
  assert.equal(c, "P3");
  updateParticipant(m, "A", { kind: "actor" });
  const id = addMessage(m, "B", c, "get", "->>");
  updateMessage(m, id, { text: "lookup", arrow: "-)" });
  assert.ok(moveMessage(m, id, -1));
  assert.ok(!moveMessage(m, messageOrder(m)[0], -1));
  assert.equal(writeSequence(m), "sequenceDiagram\n  actor A\n  participant B as Server#59; main\n  participant P3 as Cache\n  A->>B: hi\n  B-)P3: lookup\n  B-->>A: hey");
  removeParticipant(m, "A");
  assert.equal(writeSequence(m), "sequenceDiagram\n  participant B as Server#59; main\n  participant P3 as Cache\n  B-)P3: lookup");
  removeMessage(m, id);
  assert.equal(writeSequence(m), "sequenceDiagram\n  participant B as Server#59; main\n  participant P3 as Cache");
});

test("an alias equal to the id is kept as written", () => {
  const code = "sequenceDiagram\nparticipant A as A\nA->>A: self";
  assert.equal(writeSequence(parseSequence(code)), code);
});
