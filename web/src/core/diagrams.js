/* Mermaid diagram templates (ER, class, use case, sequence, flow...) and the icon for each kind of document. */
function docIcon(x) { return x.kind === "notebook" ? "notebook" : x.kind === "board" ? "pen" : x.kind === "diagram" ? ((DIAGRAMS[x.data.type] || {}).ic || "workflow") : "note"; }

// ---- diagramas (Mermaid): UML, ER, casos de uso, secuencia... ----
var DIAGRAMS = {
  er: { ic: "database", code: "erDiagram\n  ESTUDIANTE ||--o{ INSCRIPCION : hace\n  CURSO ||--o{ INSCRIPCION : tiene\n  PROFESOR ||--|{ CURSO : dicta\n  ESTUDIANTE {\n    int id PK\n    string nombre\n    string correo\n  }\n  CURSO {\n    int id PK\n    string nombre\n    int creditos\n  }\n  INSCRIPCION {\n    int estudiante_id FK\n    int curso_id FK\n    date fecha\n  }\n  PROFESOR {\n    int id PK\n    string nombre\n  }" },
  klass: { ic: "boxes", code: "classDiagram\n  class Usuario {\n    +int id\n    +String nombre\n    +login() bool\n  }\n  class Estudiante {\n    +String carrera\n    +inscribir(Curso c)\n  }\n  class Curso {\n    +String codigo\n    +int cupo\n  }\n  Usuario <|-- Estudiante\n  Estudiante \"*\" --> \"*\" Curso : inscribe" },
  usecase: { ic: "users", code: "flowchart LR\n  E([\"🧑 Estudiante\"])\n  P([\"👩‍🏫 Profesor\"])\n  subgraph Sistema de cursos\n    U1((Inscribirse))\n    U2((Ver notas))\n    U3((Subir tarea))\n    U4((Calificar))\n  end\n  E --- U1\n  E --- U2\n  E --- U3\n  P --- U4\n  U3 -. include .-> U1" },
  sequence: { ic: "arrowlr", code: "sequenceDiagram\n  actor U as Usuario\n  participant F as Frontend\n  participant A as API\n  participant DB as Base de datos\n  U->>F: Inicia sesión\n  F->>A: POST /login\n  A->>DB: SELECT usuario\n  DB-->>A: fila\n  A-->>F: 200 + token\n  F-->>U: Panel principal" },
  flow: { ic: "workflow", code: "flowchart TD\n  A[Inicio] --> B{¿Hay tareas?}\n  B -- Sí --> C[Elegir la más urgente]\n  C --> D[Pomodoro 25 min]\n  D --> B\n  B -- No --> E[Descanso]" },
  state: { ic: "circledot", code: "stateDiagram-v2\n  [*] --> Pendiente\n  Pendiente --> EnCurso : empezar\n  EnCurso --> Revision : terminar\n  Revision --> EnCurso : cambios\n  Revision --> Hecho : aprobar\n  Hecho --> [*]" },
  arch: { ic: "server", code: "flowchart LR\n  subgraph Cliente\n    W[Web / PWA]\n    M[Móvil]\n  end\n  subgraph Backend\n    G[API Gateway] --> S1[Servicio de usuarios]\n    G --> S2[Servicio de tareas]\n  end\n  W --> G\n  M --> G\n  S1 --> DB[(PostgreSQL)]\n  S2 --> DB\n  S2 --> Q[[Cola de eventos]]" },
  gantt: { ic: "calendar", code: "gantt\n  title Proyecto final\n  dateFormat YYYY-MM-DD\n  section Diseño\n  Requisitos      :a1, 2026-12-01, 4d\n  Modelo de datos :a2, after a1, 3d\n  section Desarrollo\n  Backend         :b1, after a2, 7d\n  Frontend        :b2, after a2, 8d\n  section Entrega\n  Pruebas y demo  :c1, after b2, 3d" }
};

export { DIAGRAMS, docIcon };
