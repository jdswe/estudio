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

private fun JsonObject.stringOrNull(key: String): String? =
    (this[key] as? JsonPrimitive)?.contentOrNull

private fun kotlinx.serialization.json.JsonElement?.numberOrNull(): Float? =
    (this as? JsonPrimitive)?.contentOrNull?.toFloatOrNull()?.takeIf { it.isFinite() }
