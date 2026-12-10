// Unit tests for the flowchart model behind the visual diagram editor (#102). Run: node --test tests/unit/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addEdge, addNode, codeOnlyLines, mapEdgeIds, nodeFromSvgId, parseFlowchart, removeEdge, removeNode, setDirection,
  updateEdge, updateNode, writeFlowchart,
} from "../../web/src/core/flowchart.js";

const shape = (m) => Object.fromEntries(Object.entries(m.nodes).map(([id, n]) => [id, [n.label, n.shape]]));
const edges = (m) => m.edges.map((e) => [e.from, e.to, e.link, e.label]);
const roundTrip = (code) => parseFlowchart(writeFlowchart(parseFlowchart(code)));

test("not a flowchart gives null", () => {
  assert.equal(parseFlowchart("sequenceDiagram\nA->>B: hi"), null);
  assert.equal(parseFlowchart(""), null);
});

test("reads the template the app ships", () => {
  const code = "flowchart TD\n  A[Inicio] --> B{¿Hay tareas?}\n  B -- Sí --> C[Elegir la más urgente]\n  C --> D[Pomodoro 25 min]\n  D --> B\n  B -- No --> E[Descanso]";
  const m = parseFlowchart(code);
  assert.equal(m.dir, "TD");
  assert.deepEqual(shape(m), {
    A: ["Inicio", "rect"], B: ["¿Hay tareas?", "diamond"], C: ["Elegir la más urgente", "rect"],
    D: ["Pomodoro 25 min", "rect"], E: ["Descanso", "rect"],
  });
  assert.deepEqual(edges(m), [["A", "B", "-->", ""], ["B", "C", "-->", "Sí"], ["C", "D", "-->", ""], ["D", "B", "-->", ""], ["B", "E", "-->", "No"]]);
  assert.equal(codeOnlyLines(m), 0);
});

test("every shape, quoted labels, pipes and chains", () => {
  const m = parseFlowchart('graph LR\nA([pill]) --> B[[sub]]\nC[(db)] -.-> D((circle))\nE{{hex}} ==>|"big #quot;x#quot;"| F>flag]\nG(round) --- H{"a [b]"}\nI --> J --> K');
  assert.equal(m.keyword, "graph");
  assert.equal(m.dir, "LR");
  assert.deepEqual(shape(m).A, ["pill", "stadium"]);
  assert.deepEqual(shape(m).B, ["sub", "subroutine"]);
  assert.deepEqual(shape(m).C, ["db", "cylinder"]);
  assert.deepEqual(shape(m).D, ["circle", "circle"]);
  assert.deepEqual(shape(m).E, ["hex", "hexagon"]);
  assert.deepEqual(shape(m).F, ["flag", "flag"]);
  assert.deepEqual(shape(m).G, ["round", "round"]);
  assert.deepEqual(shape(m).H, ["a [b]", "diamond"]);
  assert.deepEqual(edges(m).slice(1, 4), [["C", "D", "-.->", ""], ["E", "F", "==>", 'big "x"'], ["G", "H", "---", ""]]);
  assert.deepEqual(edges(m).slice(4), [["I", "J", "-->", ""], ["J", "K", "-->", ""]]);
});

test("round trip keeps nodes, labels, shapes and edges", () => {
  for (const code of [
    "flowchart TD\n  A[Start] -->|yes| B{Choice}\n  B --> C((Done))",
    'graph LR\nA(["a, b"]) -.->|"x | y"| B[[sub]]\nB ==> C{{hex}}',
    "flowchart TD\nA --> B\nA --> B\nB --- C",
  ]) {
    const a = parseFlowchart(code), b = roundTrip(code);
    assert.deepEqual(shape(b), shape(a), code);
    assert.deepEqual(edges(b), edges(a), code);
  }
});

test("unsupported lines stay verbatim and in place", () => {
  const code = [
    "---", "title: Plan", "---",
    "flowchart TD",
    "  %% a comment",
    "  subgraph Week", "    A[Read] --> B[Practice]", "  end",
    "  B --> C",
    "  classDef hot fill:#f96", "  class C hot", "  style A stroke:#333", "  click A callback",
    "  X & Y --> Z",
  ].join("\n");
  const m = parseFlowchart(code);
  assert.equal(codeOnlyLines(m), 7); // subgraph, end, classDef, class, style, click, "&"; not frontmatter or comments
  const id = addNode(m, "Rest", "round");
  addEdge(m, "C", id, "then");
  const out = writeFlowchart(m).split("\n");
  for (const keep of ["---", "title: Plan", "  %% a comment", "  subgraph Week", "  end", "  classDef hot fill:#f96", "  class C hot", "  style A stroke:#333", "  click A callback", "  X & Y --> Z"]) {
    assert.ok(out.includes(keep), keep);
  }
  // Statements inside the subgraph keep their indentation, so they stay inside it.
  assert.ok(out.includes("    A[Read] --> B[Practice]"));
  // New statements go after the last understood statement, before the trailing style block.
  assert.ok(out.indexOf("  " + id + "(Rest)") < out.indexOf("  classDef hot fill:#f96"));
  assert.ok(out.includes("  C -->|then| " + id));
});

test("edits: add, rename, reshape, connect, label, delete", () => {
  const m = parseFlowchart("flowchart TD\n  A[Start] --> B[End]");
  const n = addNode(m, "Middle", "diamond");
  assert.equal(n, "N3");
  addEdge(m, "A", n, "");
  updateNode(m, "B", { label: 'Done "ok"', shape: "stadium" });
  const e = m.edges.find((x) => x.from === "A" && x.to === "B").id;
  updateEdge(m, e, { label: "skip" });
  assert.equal(writeFlowchart(m), 'flowchart TD\n  A[Start] -->|skip| B(["Done #quot;ok#quot;"])\n  N3{Middle}\n  A --> N3');
  removeNode(m, "B");
  assert.equal(writeFlowchart(m), "flowchart TD\n  N3{Middle}\n  A[Start] --> N3");
  removeEdge(m, m.edges[0].id);
  assert.equal(writeFlowchart(m), "flowchart TD\n  N3{Middle}");
  setDirection(m, "LR");
  setDirection(m, "sideways");
  assert.equal(writeFlowchart(m), "flowchart LR\n  N3{Middle}");
});

test("a node declared by its id alone keeps no invented label", () => {
  const m = parseFlowchart("flowchart TD\nA --> B");
  assert.equal(writeFlowchart(m), "flowchart TD\nA --> B");
});

test("labels with Mermaid punctuation are quoted so the code stays valid", () => {
  const m = parseFlowchart("flowchart TD\nA[x]");
  updateNode(m, "A", { label: "f(x) = [1]; y|z" });
  assert.equal(writeFlowchart(m), 'flowchart TD\nA["f(x) = [1]; y|z"]');
  assert.deepEqual(shape(parseFlowchart(writeFlowchart(m))).A, ["f(x) = [1]; y|z", "rect"]);
});

test("SVG ids map back to the model", () => {
  const m = parseFlowchart("flowchart TD\nA --> B\nX & Y --> Z\nA --> B\nB --> C_1");
  const [ab1, ab2, bc] = m.edges.map((e) => e.id);
  // Mermaid counts every edge, including X-->Z and Y-->Z from the code-only line.
  assert.deepEqual(mapEdgeIds(m, ["L_A_B_0", "L_X_Z_1", "L_Y_Z_2", "L_A_B_3", "L_B_C_1_4"]), [ab1, null, null, ab2, bc]);
  assert.equal(nodeFromSvgId(m, "flowchart-C_1-7"), "C_1");
  assert.equal(nodeFromSvgId(m, "flowchart-Q-2"), null);
  assert.equal(nodeFromSvgId(m, "something"), null);
});
