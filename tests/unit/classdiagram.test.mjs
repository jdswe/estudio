// Unit tests for the class-diagram model behind the visual editor (#102). Run: node --test tests/unit/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addClass, addMember, addRel, classFromSvgId, codeOnlyLines, membersEditable, parseClass, relOrder, removeClass, removeMember,
  removeRel, renameClass, unreadRels, updateMember, updateRel, writeClass,
} from "../../web/src/core/classdiagram.js";

const TEMPLATE = 'classDiagram\n  class Usuario {\n    +int id\n    +String nombre\n    +login() bool\n  }\n  class Estudiante {\n    +String carrera\n    +inscribir(Curso c)\n  }\n  class Curso {\n    +String codigo\n    +int cupo\n  }\n  Usuario <|-- Estudiante\n  Estudiante "*" --> "*" Curso : inscribe';
const rels = (m) => relOrder(m).map((id) => { const r = m.rels[id]; return [r.from, r.fromCard, r.arrow, r.toCard, r.to, r.label]; });

test("not a class diagram gives null", () => {
  assert.equal(parseClass("erDiagram\n  A ||--o{ B : x"), null);
  assert.equal(parseClass(""), null);
});

test("reads the template the app ships and writes it back unchanged", () => {
  const m = parseClass(TEMPLATE);
  assert.deepEqual(m.order, ["Usuario", "Estudiante", "Curso"]);
  assert.deepEqual(m.cls.Usuario.members, ["+int id", "+String nombre", "+login() bool"]);
  assert.deepEqual(rels(m), [["Usuario", "", "<|--", "", "Estudiante", ""], ["Estudiante", "*", "-->", "*", "Curso", "inscribe"]]);
  assert.equal(writeClass(m), TEMPLATE);
  assert.equal(codeOnlyLines(m), 0);
});

test("every arrow, bare declarations and implicit classes round-trip", () => {
  const code = 'classDiagram\n  class Vacia\n  A *-- B\n  A o-- C\n  B ..> C : usa\n  C ..|> D\n  D -- E\n  E .. F\n  F --|> A\n  G "1" --o "0..*" A : tiene muchos';
  const m = parseClass(code);
  assert.deepEqual(rels(m).map((r) => r[2]), ["*--", "o--", "..>", "..|>", "--", "..", "--|>", "--o"]);
  assert.deepEqual(m.order, ["Vacia", "A", "B", "C", "D", "E", "F", "G"]);
  assert.equal(writeClass(m), code);
  assert.equal(unreadRels(m), 0);
});

test("unsupported lines stay verbatim and lock what they describe", () => {
  const code = [
    "---", "title: Escuela", "---", "classDiagram", "  direction LR", "  %% comentario",
    "  class Lista~T~ {", "    +add(T x)", "  }", "  <<interface>> Forma", "  Forma : +area() double",
    "  class Circulo {", "    +double r", "  }", "  Circulo ..|> Forma", "  note for Circulo \"redondo\"", "  style Circulo fill:#f96",
  ].join("\n");
  const m = parseClass(code);
  assert.equal(codeOnlyLines(m), 8);
  assert.equal(membersEditable(m, "Forma"), false);
  assert.equal(membersEditable(m, "Lista"), false);
  assert.equal(addMember(m, "Forma", "+x"), -1);
  assert.equal(renameClass(m, "Forma", "Shape"), null);
  const id = addClass(m, "Cuadrado perfecto");
  assert.equal(id, "Cuadrado_perfecto");
  addRel(m, id, "Forma", "..|>");
  const out = writeClass(m).split("\n");
  for (const l of code.split("\n")) assert.ok(out.includes(l), l);
  // New statements go after the last understood one, before trailing notes and styles.
  assert.ok(out.indexOf("  Cuadrado_perfecto ..|> Forma") < out.indexOf('  note for Circulo "redondo"'));
});

test("a relation line the model can't read disables line matching", () => {
  assert.equal(unreadRels(parseClass("classDiagram\n  A --> B\n  A~T~ <|-- C")), 1);
});

test("edits: classes, members and relations", () => {
  const m = parseClass("classDiagram\n  A --> B");
  assert.equal(renameClass(m, "A", "Cuenta bancaria"), "Cuenta_bancaria");
  assert.equal(renameClass(m, "B", "Cuenta_bancaria"), null);
  assert.equal(renameClass(m, "B", "!!"), null);
  addMember(m, "B", "+int saldo");
  addMember(m, "B", "+retirar(int n) {x}\nbool");
  updateMember(m, "B", 0, "-int saldo");
  const r = relOrder(m)[0];
  updateRel(m, r, { arrow: "*--", fromCard: '1"', toCard: "1..*", label: "contiene" });
  assert.equal(writeClass(m), "classDiagram\n  Cuenta_bancaria \"1'\" *-- \"1..*\" B : contiene\n  class B {\n    -int saldo\n    +retirar(int n) x bool\n  }");
  updateMember(m, "B", 1, "  ");
  removeMember(m, "B", 0);
  assert.equal(addClass(m, ""), "Class");
  assert.equal(addClass(m, ""), "Class2");
  removeClass(m, "B");
  assert.equal(m.rels[r], undefined);
  removeRel(m, r);
  assert.equal(writeClass(m), "classDiagram\n  class Class\n  class Class2");
});

test("SVG node ids map back to classes", () => {
  const m = parseClass("classDiagram\n  Usuario_2 --> B");
  assert.equal(classFromSvgId(m, "classId-Usuario_2-0"), "Usuario_2");
  assert.equal(classFromSvgId(m, "classId-Q-3"), null);
  assert.equal(classFromSvgId(m, "flowchart-A-1"), null);
});
