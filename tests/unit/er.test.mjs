// Unit tests for the ER-diagram model behind the visual editor (#102). Run: node --test tests/unit/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addAttr, addEntity, addRel, attrsEditable, codeOnlyLines, entityFromSvgId, parseEr, relOrder, removeAttr, removeEntity, removeRel,
  renameEntity, unreadRels, updateAttr, updateRel, writeEr,
} from "../../web/src/core/er.js";

const TEMPLATE = "erDiagram\n  ESTUDIANTE ||--o{ INSCRIPCION : hace\n  CURSO ||--o{ INSCRIPCION : tiene\n  PROFESOR ||--|{ CURSO : dicta\n  ESTUDIANTE {\n    int id PK\n    string nombre\n    string correo\n  }\n  CURSO {\n    int id PK\n    string nombre\n    int creditos\n  }\n  INSCRIPCION {\n    int estudiante_id FK\n    int curso_id FK\n    date fecha\n  }\n  PROFESOR {\n    int id PK\n    string nombre\n  }";
const rels = (m) => relOrder(m).map((id) => { const r = m.rels[id]; return [r.from, r.left, r.dashed ? ".." : "--", r.right, r.to, r.label]; });

test("not an ER diagram gives null", () => {
  assert.equal(parseEr("classDiagram\nA <|-- B"), null);
  assert.equal(parseEr(""), null);
});

test("reads the template the app ships and writes it back unchanged", () => {
  const m = parseEr(TEMPLATE);
  assert.deepEqual(m.order, ["ESTUDIANTE", "INSCRIPCION", "CURSO", "PROFESOR"]);
  assert.deepEqual(rels(m)[2], ["PROFESOR", "one", "--", "many", "CURSO", "dicta"]);
  assert.deepEqual(m.ents.INSCRIPCION.attrs[0], { type: "int", name: "estudiante_id", key: "FK", comment: null });
  assert.equal(writeEr(m), TEMPLATE);
  assert.equal(codeOnlyLines(m), 0);
});

test("every cardinality, dashed lines, quoted labels, keys and comments round-trip", () => {
  const code = 'erDiagram\n  A |o..o| B : "may have"\n  B }|--|{ C : links\n  C }o--o{ LINE-ITEM : "x y"\n  A {\n    varchar(20) code PK, UK "the code"\n    int b_id FK\n  }';
  const m = parseEr(code);
  assert.deepEqual(rels(m), [
    ["A", "zeroOne", "..", "zeroOne", "B", "may have"], ["B", "many", "--", "many", "C", "links"],
    ["C", "zeroMany", "--", "zeroMany", "LINE-ITEM", "x y"],
  ]);
  assert.deepEqual(m.ents.A.attrs[0], { type: "varchar(20)", name: "code", key: "PK,UK", comment: "the code" });
  assert.equal(writeEr(m), code);
});

test("unsupported lines and blocks stay verbatim", () => {
  const code = [
    "---", "title: School", "---", "erDiagram", "  direction LR", "  %% comment",
    '  CUSTOMER["Customer"] {', "    string name", "  }",
    "  ORDER {", "    string id PK", "    weird line here !!", "  }",
    "  CUSTOMER ||--o{ ORDER : places", "  style ORDER fill:#f96",
  ].join("\n");
  const m = parseEr(code);
  assert.equal(codeOnlyLines(m), 9);
  assert.equal(unreadRels(m), 0);
  const id = addEntity(m, "Product line");
  assert.equal(id, "Product_line");
  addRel(m, "ORDER", id, "contains");
  const out = writeEr(m).split("\n");
  for (const l of code.split("\n")) assert.ok(out.includes(l), l);
  // New statements go after the last understood one, before trailing styles.
  assert.ok(out.indexOf("  Product_line {") < out.indexOf("  style ORDER fill:#f96"));
  assert.ok(out.includes("  ORDER ||--o{ Product_line : contains"));
  // ORDER's block is kept as text, so its attributes are code-only: no second block appears.
  assert.equal(attrsEditable(m, "ORDER"), false);
  assert.equal(addAttr(m, "ORDER", { type: "int", name: "x" }), -1);
  assert.equal(writeEr(m).match(/ORDER \{/g).length, 1);
});

test("a relationship line the model can't read disables line matching", () => {
  assert.equal(unreadRels(parseEr('erDiagram\n  A ||--o{ B : ok\n  A["x"] ||--|| C : alias')), 1);
});

test("edits: entities, attributes and relationships", () => {
  const m = parseEr("erDiagram\n  A ||--o{ B : has");
  assert.equal(renameEntity(m, "A", "Customer account"), "Customer_account");
  assert.equal(renameEntity(m, "B", "Customer_account"), null);
  assert.equal(renameEntity(m, "B", "!!"), null);
  addAttr(m, "B", { type: "big int", name: "total amount", key: "PK" });
  addAttr(m, "B", { type: "", name: "", key: "XX" });
  updateAttr(m, "B", 1, { type: "date", name: "at" });
  const r = relOrder(m)[0];
  updateRel(m, r, { left: "zeroOne", right: "many", dashed: true, label: 'is "big"' });
  assert.equal(writeEr(m), "erDiagram\n  Customer_account |o..|{ B : \"is 'big'\"\n  B {\n    big_int total_amount PK\n    date at\n  }");
  removeAttr(m, "B", 0);
  const e = addEntity(m, "");
  assert.equal(e, "ENTITY");
  assert.equal(addEntity(m, ""), "ENTITY2");
  removeEntity(m, "B");
  removeRel(m, r);
  assert.equal(writeEr(m), "erDiagram\n  ENTITY {\n    int id PK\n  }\n  ENTITY2 {\n    int id PK\n  }");
});

test("SVG group ids map back to entities", () => {
  const m = parseEr("erDiagram\n  LINE-ITEM ||--|| A : x");
  assert.equal(entityFromSvgId(m, "entity-LINE-ITEM-b9056fcd-406e-5c16-91b9-c3e69b90a254"), "LINE-ITEM");
  assert.equal(entityFromSvgId(m, "entity-Q-b9056fcd-406e-5c16-91b9-c3e69b90a254"), null);
  assert.equal(entityFromSvgId(m, "nope"), null);
});
