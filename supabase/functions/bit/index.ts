// Bit: the Estudio assistant. Supabase Edge Function (Deno).
// The app sends the chat so far plus a snapshot of the user's data; the model answers with text
// and tool calls (create_task, create_event, ...). The app applies the tool calls on the device
// (they sync to Supabase with the user's own row-level security) and sends the results back.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   GEMINI_API_KEY     for provider "gemini" (default; Google AI Studio has a free tier)
//   ANTHROPIC_API_KEY  for provider "claude" (Claude Haiku 5.5, paid, optional)
// Set at least one. If the chosen provider's key is missing, the other one is used.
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

const SYSTEM = `You are Bit, the friendly assistant inside Estudio, a study and productivity app for university students and software engineers.

Your job is to organize the user's work in the app for them. When the user tells you about things they have to do, deadlines, meetings, classes, projects or ideas, call the tools to put them in the app; do not just describe what they could do. One message can need several tool calls; make them all. When the user pastes or attaches a document (syllabus, assignment list, schedule, notes), read it and create the tasks, events, notes or project it implies.

How to decide:
- Something to hand in or do, with or without a date: create_task. A due date without a time is fine. Use the user's own words for the title, short and clear.
- Something at a fixed time with other people (meeting, call, group session, interview): create_event with type "meeting". A study session the user wants to block: type "study".
- A larger piece of work with several steps: create_project, then create_task for each step with that project name.
- Information to keep (class notes, summaries, ideas, a document's content): create_note, in Markdown, inside a folder that fits (e.g. "Semester 5/Databases"). Reuse folder and project names that already exist in the context.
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
  const data = await res.json();
  if (!res.ok) return json({ error: "provider_error", provider: "gemini", detail: data?.error?.message || res.status }, 502);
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
    if (err instanceof Anthropic.APIError) return json({ error: "provider_error", provider: "claude", detail: err.message }, 502);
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

  // Use the provider the user picked; if its key is not set, use the other one (Gemini has a free tier).
  const hasClaude = !!Deno.env.get("ANTHROPIC_API_KEY"), hasGemini = !!Deno.env.get("GEMINI_API_KEY");
  let provider = body.provider === "claude" ? "claude" : "gemini";
  if (provider === "claude" && !hasClaude && hasGemini) provider = "gemini";
  if (provider === "gemini" && !hasGemini && hasClaude) provider = "claude";
  return provider === "gemini" ? callGemini(messages) : callClaude(messages);
});
