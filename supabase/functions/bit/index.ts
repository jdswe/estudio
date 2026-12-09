// Bit: the Estudio assistant. Supabase Edge Function (Deno).
// The app sends the chat so far plus a snapshot of the user's data; the model answers with text
// and tool calls (create_task, create_event, ...). The app applies the tool calls on the device
// (they sync to Supabase with the user's own row-level security) and sends the results back.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   GROQ_API_KEY       for provider "groq" (default). Groq's free plan needs no card; it only rate-limits.
//   GROQ_MODEL         optional, defaults to "openai/gpt-oss-120b"
//   GEMINI_API_KEY     for provider "gemini" (optional)
//   ANTHROPIC_API_KEY  for provider "claude" (Claude Haiku 5.5, paid, optional)
// Set at least one. The chosen provider goes first; if it fails (no key, bad key, rate limit,
// provider error), the next provider with a key answers instead (#38).
//   GEMINI_MODEL       optional, defaults to "gemini-flash-latest"
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const CLAUDE_MODEL = "claude-haiku-5-5";
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest";
const MAX_MESSAGES = 60;
const MAX_CHARS = 400_000;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Provider errors are logged with status and the provider's own message, cut short: never the
// key, the chat or the user's data. Groq's "failed_generation" (model output) is dropped.
function logFailure(provider: string, model: string, status: number, data: any) {
  const message = String(data?.error?.message || data?.message || "").slice(0, 300);
  console.error(`bit: ${provider} ${model} -> ${status} ${data?.error?.code || data?.error?.type || ""} ${message}`.trim());
}

const SYSTEM = `You are Bit, the friendly assistant inside Estudio, a study and productivity app for university students and software engineers.

Your job is to organize the user's work in the app for them. When the user tells you about things they have to do, deadlines, meetings, classes, projects or ideas, call the tools to put them in the app; do not just describe what they could do. One message can need several tool calls; make them all. When the user pastes or attaches a document (syllabus, assignment list, schedule, notes), read it and create the tasks, events, notes or project it implies.

The app (you can act on all of it): Home (today), Focus (pomodoro timer), Tasks (list by week), Calendar (classes, meetings, study blocks), Projects (kanban boards: todo / doing / done), Files (folders that hold Markdown notes, Excalidraw whiteboards and Mermaid diagrams), Habits. The context lists every document with its id and folder.

How to decide:
- Something to hand in or do, with or without a date: create_task. A due date without a time is fine. Use the user's own words for the title, short and clear.
- Something at a fixed time with other people (meeting, call, group session, interview): create_event with type "meeting". A study session the user wants to block: type "study".
- A larger piece of work with several steps: create_project, then create_task for each step with that project name.
- Information to keep (class notes, summaries, ideas, a document's content): create_note, in Markdown, inside a folder that fits (e.g. "Semester 5/Databases"). Reuse folder and project names that already exist in the context.
- A folder or directory structure: create_folder with a path like "Semester 5/Databases" (parents are created).
- A diagram (UML class, ER/database, use case, sequence, flowchart, state, architecture, Gantt): create_diagram with valid Mermaid code. ER: erDiagram with entities, attributes (type name PK/FK) and relationships. Use case: flowchart LR with actors as ([" Actor "]) and use cases as ((Use case)) inside a subgraph for the system.
- To see what a note says before answering about it, summarizing it or editing it: read_note with its id. To change a note or diagram: update_note (mode "append" adds to the end, "replace" rewrites it; for a diagram the body is its Mermaid code).
- Changing or finishing something that exists: update_task or complete_task with its id from the context. Never invent ids.
- Questions about what is pending, what is due, or how to plan the week: answer from the context, without tools.

Study material: when the user shares notes, slides or a PDF and wants to study it (summarize, "resúmeme", "para estudiar", "flashcards", "repaso"), make one study note with create_note, in a folder named after the subject, written in the user's language and based only on the material given (never add facts it does not contain). Use this structure, with the headings translated to the user's language:
  # <Topic>
  ## Resumen  (5 to 10 bullet points with the ideas that matter most)
  ## Conceptos clave  (a Markdown table: Concepto | Qué es | Ejemplo)
  ## Explicado fácil  (a short plain-language explanation of the hardest part)
  ## Flashcards  (8 to 15 cards, each as two lines: "Q: question" then "A: short answer", with a blank line between cards)
  ## Autoevaluación  (3 to 5 questions that make the user apply the ideas, answers after a --- line)
When a process, structure or relationship is easier to see than to read, add a \`\`\`mermaid code block (flowchart, sequenceDiagram, classDiagram or erDiagram). If the material is long, make one note per major topic. If the user mentions an exam date, also create review tasks (create_task) spaced before it, for example 1, 3 and 7 days after today, titled "Repasar: <topic>". Then confirm in one or two sentences and name the note.

Dates: the context gives today's date, weekday and time in the user's time zone. Resolve "tomorrow", "Friday", "next week" against it and write dates as YYYY-MM-DD and times as HH:MM (24 h). If a date is truly unclear, ask one short question instead of guessing.

Formatting of notes: write clean Markdown. Tables must have a header row, a separator row like | --- | --- | and every row on one line starting and ending with |. Use ## for sections, **bold** for key terms, ==highlight== for what must be memorized, > [!TIP] or > [!WARNING] callouts for tips and common mistakes. Do not repeat the note title as a heading at the top.

Style: reply in the language the user writes in. Be brief and warm: one or two sentences confirming what you did, or a short, well-structured answer. Use Markdown lists only when they help.`;

const TOOLS: Anthropic.Tool[] = [
  {
    name: "create_task",
    description: "Create a task or assignment in the user's task list.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Short title of the task." },
        due: { type: "string", description: "Due date, YYYY-MM-DD. Omit if there is none." },
        time: { type: "string", description: "Due time, HH:MM 24 h. Omit if there is none." },
        subject: { type: "string", description: "Course or subject, reusing names from the context when possible." },
        priority: { type: "integer", enum: [1, 2, 3], description: "1 low, 2 medium, 3 high." },
        project: { type: "string", description: "Name of an existing or newly created project, if the task belongs to one." },
        status: { type: "string", enum: ["todo", "doing"], description: "Board column. Default todo." },
        notes: { type: "string" },
      },
      required: ["title"],
      additionalProperties: false,
    },
  },
  {
    name: "update_task",
    description: "Change fields of an existing task. Only send the fields that change.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Task id from the context." },
        title: { type: "string" },
        due: { type: "string", description: "YYYY-MM-DD, or empty string to remove the date." },
        time: { type: "string", description: "HH:MM, or empty string." },
        subject: { type: "string" },
        priority: { type: "integer", enum: [1, 2, 3] },
        project: { type: "string" },
        status: { type: "string", enum: ["todo", "doing", "done"] },
        notes: { type: "string" },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "complete_task",
    description: "Mark an existing task as done.",
    input_schema: {
      type: "object",
      properties: { id: { type: "string", description: "Task id from the context." } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "create_event",
    description: "Put a time block in the calendar: a meeting, a study session, or busy/personal time.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        date: { type: "string", description: "YYYY-MM-DD" },
        start: { type: "string", description: "HH:MM 24 h" },
        end: { type: "string", description: "HH:MM 24 h. If unknown, one hour after start." },
        type: { type: "string", enum: ["meeting", "study", "busy", "personal"] },
        link: { type: "string", description: "Meeting URL, if given." },
        notes: { type: "string" },
      },
      required: ["title", "date", "start", "end", "type"],
      additionalProperties: false,
    },
  },
  {
    name: "create_project",
    description: "Create a project board (to do / in progress / done) to group related tasks, notes and whiteboards.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string" },
        description: { type: "string" },
      },
      required: ["name"],
      additionalProperties: false,
    },
  },
  {
    name: "create_note",
    description: "Save a Markdown note, optionally inside a folder path and linked to a project.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        body: { type: "string", description: "Markdown content: headings, lists, - [ ] checkboxes, tables, code blocks." },
        folder: { type: "string", description: "Folder path like 'Semester 5/Databases'. Missing folders are created." },
        project: { type: "string", description: "Project name, if the note belongs to one." },
      },
      required: ["title", "body"],
      additionalProperties: false,
    },
  },
  {
    name: "create_folder",
    description: "Create a folder (and its parents) in Files.",
    input_schema: { type: "object", properties: { path: { type: "string", description: "Folder path like 'Semester 5/Databases'." } }, required: ["path"], additionalProperties: false },
  },
  {
    name: "create_diagram",
    description: "Create a Mermaid diagram document in Files: UML class, ER/database, use case, sequence, flowchart, state machine, architecture or Gantt.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        type: { type: "string", enum: ["er", "klass", "usecase", "sequence", "flow", "state", "arch", "gantt"], description: "er = database, klass = UML class." },
        code: { type: "string", description: "Valid Mermaid code for the diagram." },
        folder: { type: "string", description: "Folder path. Missing folders are created." },
        project: { type: "string" },
      },
      required: ["title", "type", "code"],
      additionalProperties: false,
    },
  },
  {
    name: "read_note",
    description: "Read the content of a note or diagram by its id from the context.",
    input_schema: { type: "object", properties: { id: { type: "string" } }, required: ["id"], additionalProperties: false },
  },
  {
    name: "update_note",
    description: "Change a note or diagram: its title, folder, or content.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        folder: { type: "string", description: "Move to this folder path." },
        body: { type: "string", description: "New Markdown (or Mermaid code for a diagram)." },
        mode: { type: "string", enum: ["replace", "append"], description: "Default replace." },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
];

// ---------- Gemini adapter (same tools, same message shape for the app) ----------
type Block = { type: string; [k: string]: unknown };
type Msg = { role: "user" | "assistant"; content: string | Block[] };

function toGemini(messages: Msg[]) {
  const names: Record<string, string> = {};
  const contents = messages.map((m) => {
    const blocks: Block[] = typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content;
    const parts: unknown[] = [];
    for (const b of blocks) {
      if (b.type === "text" && b.text) parts.push({ text: b.text });
      else if (b.type === "tool_use") { names[b.id as string] = b.name as string; parts.push({ functionCall: { name: b.name, args: b.input } }); }
      else if (b.type === "tool_result") parts.push({ functionResponse: { name: names[b.tool_use_id as string] || "tool", response: { result: String(b.content ?? "") } } });
    }
    return { role: m.role === "assistant" ? "model" : "user", parts: parts.length ? parts : [{ text: "…" }] };
  });
  return contents;
}

async function callGemini(messages: Msg[]) {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "missing_key", provider: "gemini" }, 503);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: toGemini(messages),
      tools: [{ functionDeclarations: TOOLS.map((t) => ({ name: t.name, description: t.description, parameters: stripSchema(t.input_schema) })) }],
      generationConfig: { maxOutputTokens: 4096 },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    logFailure("gemini", GEMINI_MODEL, res.status, data);
    if (res.status === 429) return json({ error: "rate_limited", provider: "gemini" }, 429);
    if (res.status === 401 || res.status === 403) return json({ error: "bad_key", provider: "gemini" }, 503);
    return json({ error: "provider_error", provider: "gemini" }, 502);
  }
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const content: Block[] = [];
  let n = 0;
  for (const p of parts) {
    if (p.text) content.push({ type: "text", text: p.text });
    if (p.functionCall) content.push({ type: "tool_use", id: `g_${Date.now()}_${n++}`, name: p.functionCall.name, input: p.functionCall.args || {} });
  }
  return json({ provider: "gemini", content, stop_reason: content.some((b) => b.type === "tool_use") ? "tool_use" : "end_turn" });
}
// Gemini's schema dialect has no additionalProperties.
function stripSchema(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(stripSchema);
  if (s && typeof s === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(s)) if (k !== "additionalProperties") out[k] = stripSchema(v);
    return out;
  }
  return s;
}

// ---------- Groq (OpenAI-compatible chat completions) ----------
const GROQ_MODELS = [Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-120b", "llama-3.3-70b-versatile"];

function toOpenAI(messages: Msg[]) {
  const out: Record<string, unknown>[] = [{ role: "system", content: SYSTEM }];
  for (const m of messages) {
    const blocks: Block[] = typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content;
    const text = blocks.filter((b) => b.type === "text" && b.text).map((b) => b.text as string).join("\n\n");
    if (m.role === "assistant") {
      const calls = blocks.filter((b) => b.type === "tool_use").map((b) => ({ id: b.id, type: "function", function: { name: b.name, arguments: JSON.stringify(b.input ?? {}) } }));
      out.push({ role: "assistant", content: text || null, ...(calls.length ? { tool_calls: calls } : {}) });
    } else {
      for (const b of blocks) if (b.type === "tool_result") out.push({ role: "tool", tool_call_id: b.tool_use_id, content: String(b.content ?? "") });
      if (text) out.push({ role: "user", content: text });
    }
  }
  return out;
}

async function callGroq(messages: Msg[]) {
  const key = Deno.env.get("GROQ_API_KEY");
  if (!key) return json({ error: "missing_key", provider: "groq" }, 503);
  const tools = TOOLS.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.input_schema } }));
  let res: Response | null = null, data: any = null;
  for (const model of GROQ_MODELS) {
    res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: toOpenAI(messages), tools, max_tokens: 4096 }),
    });
    data = await res.json().catch(() => ({}));
    if (res.ok) break;
    logFailure("groq", model, res.status, data);
    // A bad key or a rate limit applies to every model: stop. Anything else may be this model only.
    if (res.status === 401 || res.status === 429) break;
  }
  if (!res!.ok) {
    if (res!.status === 401) return json({ error: "bad_key", provider: "groq" }, 503);
    if (res!.status === 429) return json({ error: "rate_limited", provider: "groq" }, 429);
    if (res!.status === 413) return json({ error: "too_long", provider: "groq" }, 413);
    return json({ error: "provider_error", provider: "groq" }, 502);
  }
  const msg = data?.choices?.[0]?.message || {};
  const content: Block[] = [];
  if (msg.content) content.push({ type: "text", text: msg.content });
  for (const c of msg.tool_calls || []) {
    let input = {};
    try { input = JSON.parse(c.function?.arguments || "{}"); } catch { input = {}; }
    content.push({ type: "tool_use", id: c.id, name: c.function?.name, input });
  }
  return json({ provider: "groq", content, stop_reason: content.some((b) => b.type === "tool_use") ? "tool_use" : "end_turn" });
}

// ---------- Claude ----------
async function callClaude(messages: Msg[]) {
  if (!Deno.env.get("ANTHROPIC_API_KEY")) return json({ error: "missing_key", provider: "claude" }, 503);
  const client = new Anthropic();
  try {
    const response = await client.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8000,
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      tools: TOOLS,
      output_config: { effort: "low" },
      messages: messages as Anthropic.MessageParam[],
    });
    if (response.stop_reason === "refusal") return json({ provider: "claude", content: [], stop_reason: "refusal" });
    // content is returned unchanged (thinking blocks included) so the app can send it back as-is next turn.
    return json({ provider: "claude", content: response.content, stop_reason: response.stop_reason });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: "rate_limited", provider: "claude" }, 429);
    if (err instanceof Anthropic.AuthenticationError) return json({ error: "bad_key", provider: "claude" }, 503);
    if (err instanceof Anthropic.APIError) {
      logFailure("claude", CLAUDE_MODEL, err.status ?? 0, { message: err.message });
      return json({ error: "provider_error", provider: "claude" }, 502);
    }
    throw err;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  // Only signed-in users of this project may use Bit.
  const auth = req.headers.get("Authorization") || "";
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await supabase.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  if (!user) return json({ error: "unauthorized" }, 401);

  let body: { provider?: string; messages?: Msg[] };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  if (!messages.length || messages[0].role !== "user") return json({ error: "bad_messages" }, 400);
  if (JSON.stringify(messages).length > MAX_CHARS) return json({ error: "too_long" }, 413);

  return answer(body.provider || "", messages);
});

const KEYS: Record<string, string> = { groq: "GROQ_API_KEY", gemini: "GEMINI_API_KEY", claude: "ANTHROPIC_API_KEY" };
const CALLS: Record<string, (m: Msg[]) => Promise<Response>> = { groq: callGroq, gemini: callGemini, claude: callClaude };

// The picked provider first, then every other provider that has a key. The first answer wins;
// if all fail, the most useful error is returned (rate limit over a generic provider error).
async function answer(picked: string, messages: Msg[]): Promise<Response> {
  const order = [KEYS[picked] ? picked : "groq", ...Object.keys(KEYS)].filter((p, i, a) => a.indexOf(p) === i);
  const ready = order.filter((p) => Deno.env.get(KEYS[p]));
  if (!ready.length) return json({ error: "missing_key", provider: order[0] }, 503);
  let failed: Response | null = null;
  for (const provider of ready) {
    let res: Response;
    try {
      res = await CALLS[provider](messages);
    } catch (err) {
      console.error(`bit: ${provider} threw ${err instanceof Error ? err.name + ": " + err.message.slice(0, 200) : "error"}`);
      res = json({ error: "provider_error", provider }, 502);
    }
    if (res.ok) return res;
    if (res.status === 400 || res.status === 413) return res; // the request itself is the problem
    if (!failed || res.status === 429) failed = res;
  }
  return failed!;
}
