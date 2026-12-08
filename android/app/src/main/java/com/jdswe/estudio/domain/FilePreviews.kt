package com.jdswe.estudio.domain

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull

data class NotebookPoint(val x: Float, val y: Float)

data class NotebookStroke(
    val color: String,
    val width: Float,
    val highlighter: Boolean,
    val points: List<NotebookPoint>,
)

data class NotebookPage(val strokes: List<NotebookStroke>)

data class DiagramNode(val id: String, val label: String, val details: List<String> = emptyList())

data class DiagramLink(val from: String, val to: String, val label: String)

data class DiagramPreview(val nodes: List<DiagramNode>, val links: List<DiagramLink>)

private const val NOTEBOOK_WIDTH = 820f
private const val NOTEBOOK_HEIGHT = 1160f

/**
 * Parses the web notebook's `pages: [{ s: [...] }]` shape. Invalid JSON returns null so callers
 * can retain a readable source fallback; malformed individual strokes are skipped.
 */
fun parseNotebookPages(source: String): List<NotebookPage>? {
    if (source.length > 1_000_000) return null
    val pages = runCatching { Json.parseToJsonElement(source) as? JsonArray }.getOrNull() ?: return null
    if (pages.size > 80) return null

    return pages.map { rawPage ->
        val page = rawPage as? JsonObject ?: return null
        val strokes = page["s"] as? JsonArray ?: return null
        NotebookPage(
            strokes.take(1_000).mapNotNull { rawStroke ->
                val stroke = rawStroke as? JsonObject ?: return@mapNotNull null
                val rawPoints = stroke["p"] as? JsonArray ?: return@mapNotNull null
                val points = rawPoints.take(30_000).chunked(3).mapNotNull { point ->
                    if (point.size < 2) return@mapNotNull null
                    val x = point[0].numberOrNull() ?: return@mapNotNull null
                    val y = point[1].numberOrNull() ?: return@mapNotNull null
                    NotebookPoint(x.coerceIn(0f, NOTEBOOK_WIDTH), y.coerceIn(0f, NOTEBOOK_HEIGHT))
                }
                if (points.isEmpty()) return@mapNotNull null

                val color = stroke.stringOrNull("c")?.takeIf { it.matches(Regex("#[0-9a-fA-F]{6}")) } ?: "#18181b"
                val width = stroke["w"].numberOrNull()?.coerceIn(0.5f, 50f) ?: 2f
                NotebookStroke(color, width, stroke.stringOrNull("t") == "hl", points)
            },
        )
    }
}

/**
 * Reads the common Mermaid relationship forms used by flowcharts, states, classes, ER and
 * sequence diagrams. Unsupported syntax returns null and is shown as source instead.
 */
fun parseDiagramPreview(type: String, source: String): DiagramPreview? {
    if (source.isBlank() || source.length > 100_000) return null
    if (type == "gantt") return parseGanttPreview(source)

    val labels = linkedMapOf<String, String>()
    val links = mutableListOf<DiagramLink>()
    val details = linkedMapOf<String, MutableList<String>>()
    var classBlock: String? = null
    val maxLines = 500
    val labeledFlow = Regex("""^(.+?)\s+--\s*(.+?)\s+-->\s*(.+)$""")
    val labeledDottedFlow = Regex("""^(.+?)\s+-\.\s*(.+?)\s*\.->\s*(.+)$""")
    val classMultiplicity = Regex("""^(\w+)\s+"([^"]+)"\s*(-->|<\|--|--\|>)\s*"([^"]+)"\s*(\w+)(?:\s*:\s*(.*))?$""")
    val entityRelation = Regex("""^(\w+)\s+([|o{}#]+--[|o{}#]+)\s+(\w+)(?:\s*:\s*(.*))?$""")
    val arrow = Regex("""^(.+?)\s*(-->>|->>|-->|==>|---|<\|--|--\|>|->|<--)\s*(.+)$""")
    val participant = Regex("""^(?:participant|actor)\s+(\w+)(?:\s+as\s+(.+))?$""")
    val stateAlias = Regex("""^state\s+"([^"]+)"\s+as\s+(\w+)$""")

    source.lineSequence().take(maxLines).forEach { raw ->
        val line = raw.trim()
        if (line.isEmpty() || line.startsWith("%%")) return@forEach

        classBlock?.let { cls ->
            if (line == "}") { classBlock = null } else details.getOrPut(cls) { mutableListOf() } += line.take(120)
            return@forEach
        }
        Regex("""^class\s+(\w+)\s*\{$""").matchEntire(line)?.let { match ->
            classBlock = match.groupValues[1]
            labels.putIfAbsent(classBlock!!, classBlock!!)
            return@forEach
        }

        participant.matchEntire(line)?.let { match ->
            val id = match.groupValues[1]
            labels[id] = match.groupValues[2].ifBlank { id }
            return@forEach
        }

        stateAlias.matchEntire(line)?.let { match ->
            labels[match.groupValues[2]] = match.groupValues[1]
            return@forEach
        }

        val multiplicity = classMultiplicity.matchEntire(line)
        if (multiplicity != null) {
            val relationLabel = listOf(multiplicity.groupValues[2], multiplicity.groupValues[4], multiplicity.groupValues[6])
                .filter { it.isNotBlank() }
                .joinToString(" ")
            addDiagramLink(labels, links, multiplicity.groupValues[1], multiplicity.groupValues[5], relationLabel)
            return@forEach
        }

        val relation = entityRelation.matchEntire(line)
        if (relation != null) {
            val from = relation.groupValues[1]
            val to = relation.groupValues[3]
            addDiagramLink(labels, links, from, to, relation.groupValues[4])
            return@forEach
        }

        val pipedFlow = Regex("""^(.+?)\s*(-->|---|==>|-\.->)\s*\|([^|]+)\|\s*(.+)$""")
        val piped = pipedFlow.matchEntire(line)
        if (piped != null) {
            addDiagramLink(labels, links, piped.groupValues[1], piped.groupValues[4], piped.groupValues[3].trim())
            return@forEach
        }

        val labeled = labeledFlow.matchEntire(line) ?: labeledDottedFlow.matchEntire(line)
        if (labeled != null) {
            addDiagramLink(
                labels,
                links,
                labeled.groupValues[1],
                labeled.groupValues[3],
                labeled.groupValues[2].trim(),
            )
            return@forEach
        }

        val edge = arrow.matchEntire(line)
        if (edge != null) {
            val right = edge.groupValues[3]
            addDiagramLink(
                labels,
                links,
                edge.groupValues[1],
                right,
                right.substringAfter(':', "").trim(),
            )
            return@forEach
        }

        parseDiagramEndpoint(line)?.let { (id, label) ->
            if (label.isNotBlank()) labels[id] = label
        }
    }

    if (links.isEmpty() && labels.isEmpty()) return null
    if (type == "sequence") {
        links.forEach { link ->
            labels.putIfAbsent(link.from, link.from)
            labels.putIfAbsent(link.to, link.to)
        }
    }
    // Nodes can also appear on their own (a legend, an isolated state), so keep every label.
    val nodes = (links.flatMap { listOf(it.from, it.to) } + labels.keys).distinct().map { id ->
        DiagramNode(id, labels[id] ?: id, details[id].orEmpty())
    }
    return DiagramPreview(nodes, links.take(200))
}

private fun parseGanttPreview(source: String): DiagramPreview? {
    val labels = linkedMapOf<String, String>()
    val links = mutableListOf<DiagramLink>()
    val taskLine = Regex("""^(.+?)\s*:\s*([A-Za-z0-9_-]+)\s*,\s*(.+)$""")
    val dependency = Regex("""\bafter\s+([A-Za-z0-9_-]+)\b""")
    var section = ""

    source.lineSequence().take(500).forEach { raw ->
        val line = raw.trim()
        if (line.startsWith("section ")) {
            section = line.removePrefix("section ").trim()
            return@forEach
        }
        val task = taskLine.matchEntire(line) ?: return@forEach
        val label = task.groupValues[1].trim()
        val id = task.groupValues[2]
        labels[id] = label
        val previous = dependency.find(task.groupValues[3])?.groupValues?.get(1) ?: "[*]"
        links += DiagramLink(previous, id, section)
    }

    if (links.isEmpty()) return null
    val nodes = links.flatMap { listOf(it.from, it.to) }.distinct().map { id ->
        DiagramNode(id, labels[id] ?: if (id == "[*]") "Start" else id)
    }
    return DiagramPreview(nodes, links.take(200))
}

private fun addDiagramLink(
    labels: MutableMap<String, String>,
    links: MutableList<DiagramLink>,
    rawFrom: String,
    rawTo: String,
    label: String,
) {
    val from = parseDiagramEndpoint(rawFrom) ?: return
    val to = parseDiagramEndpoint(rawTo) ?: return
    if (from.second.isNotBlank()) labels.putIfAbsent(from.first, from.second)
    if (to.second.isNotBlank()) labels.putIfAbsent(to.first, to.second)
    links += DiagramLink(from.first, to.first, label.take(120))
}

private fun parseDiagramEndpoint(raw: String): Pair<String, String>? {
    val value = raw.trim()
    if (value.isEmpty()) return null
    val idMatch = Regex("""^(\[\*\]|"[^"]+"|'[^']+'|[A-Za-z0-9_][A-Za-z0-9_.-]*)""").find(value) ?: return null
    val id = idMatch.groupValues[1].trim('"', '\'')
    val shape = value.substring(idMatch.range.last + 1).trim()
    val label = when {
        '[' in shape -> shape.substringAfter('[').substringBefore(']')
        '{' in shape -> shape.substringAfter('{').substringBefore('}')
        shape.startsWith("((") -> shape.substringAfter("((").substringBefore("))")
        shape.startsWith("(") -> shape.substringAfter('(').substringBefore(')')
        else -> ""
    }.trim().trim('"', '\'')
    return id to label
}

private fun JsonObject.stringOrNull(key: String): String? =
    (this[key] as? JsonPrimitive)?.contentOrNull

private fun kotlinx.serialization.json.JsonElement?.numberOrNull(): Float? =
    (this as? JsonPrimitive)?.contentOrNull?.toFloatOrNull()?.takeIf { it.isFinite() }
