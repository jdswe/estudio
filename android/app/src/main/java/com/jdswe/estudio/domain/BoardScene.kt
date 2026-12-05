package com.jdswe.estudio.domain

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.floatOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** A shape of an Excalidraw scene, flattened to what the viewer draws. */
data class BoardElement(
    val type: String,
    val x: Float,
    val y: Float,
    val width: Float,
    val height: Float,
    /** Radians, like Excalidraw stores it. */
    val angle: Float = 0f,
    val stroke: String = "#1e1e1e",
    val fill: String = "transparent",
    val strokeWidth: Float = 1f,
    val opacity: Float = 1f,
    val text: String = "",
    val fontSize: Float = 16f,
    /** Relative to (x, y) for lines, arrows and freedraw. */
    val points: List<Pair<Float, Float>> = emptyList(),
)

data class BoardBounds(val minX: Float, val minY: Float, val maxX: Float, val maxY: Float)

/** Scale and offset that center the scene inside the canvas with a margin. */
data class BoardTransform(val scale: Float, val dx: Float, val dy: Float) {
    fun px(x: Float): Float = x * scale + dx
    fun py(y: Float): Float = y * scale + dy
}

private val json = Json { ignoreUnknownKeys = true }

/** Reads `{ elements: [...] }` (the board stores it as a JSON string) and skips deleted shapes. */
fun parseBoardScene(scene: String): List<BoardElement> = runCatching {
    val root = json.parseToJsonElement(scene).jsonObject
    (root["elements"] as? JsonArray ?: JsonArray(emptyList())).mapNotNull { raw ->
        val el = raw as? JsonObject ?: return@mapNotNull null
        if (el["isDeleted"]?.jsonPrimitive?.contentOrNull == "true") return@mapNotNull null
        val type = el["type"]?.jsonPrimitive?.contentOrNull ?: return@mapNotNull null
        if (type == "image") return@mapNotNull null
        val points = runCatching {
            (el["points"] as? JsonArray)?.mapNotNull { p ->
                val pair = p as? JsonArray ?: return@mapNotNull null
                val x = pair.getOrNull(0)?.jsonPrimitive?.floatOrNull ?: return@mapNotNull null
                val y = pair.getOrNull(1)?.jsonPrimitive?.floatOrNull ?: return@mapNotNull null
                x to y
            }
        }.getOrNull() ?: emptyList()
        BoardElement(
            type = type,
            x = el.float("x"), y = el.float("y"),
            width = el.float("width"), height = el.float("height"),
            angle = el.float("angle"),
            stroke = el["strokeColor"]?.jsonPrimitive?.contentOrNull ?: "#1e1e1e",
            fill = el["backgroundColor"]?.jsonPrimitive?.contentOrNull ?: "transparent",
            strokeWidth = el.float("strokeWidth", 1f),
            opacity = el.float("opacity", 1f),
            text = el["text"]?.jsonPrimitive?.contentOrNull.orEmpty(),
            fontSize = el.float("fontSize", 16f),
            points = points,
        )
    }
}.getOrDefault(emptyList())

private fun JsonObject.float(key: String, fallback: Float = 0f): Float =
    runCatching { this[key]?.jsonPrimitive?.floatOrNull }.getOrNull() ?: fallback

/** Bounding box of every shape, points included (lines and freedraw can stick out). */
fun boardBounds(elements: List<BoardElement>): BoardBounds? {
    if (elements.isEmpty()) return null
    var minX = Float.MAX_VALUE
    var minY = Float.MAX_VALUE
    var maxX = -Float.MAX_VALUE
    var maxY = -Float.MAX_VALUE
    fun add(x: Float, y: Float) {
        minX = minOf(minX, x); minY = minOf(minY, y); maxX = maxOf(maxX, x); maxY = maxOf(maxY, y)
    }
    elements.forEach { el ->
        add(el.x, el.y)
        add(el.x + el.width, el.y + el.height)
        el.points.forEach { (px, py) -> add(el.x + px, el.y + py) }
    }
    return BoardBounds(minX, minY, maxX, maxY)
}

fun fitBoard(bounds: BoardBounds, canvasWidth: Float, canvasHeight: Float, padding: Float): BoardTransform {
    val w = (bounds.maxX - bounds.minX).coerceAtLeast(1f)
    val h = (bounds.maxY - bounds.minY).coerceAtLeast(1f)
    val usableW = (canvasWidth - 2 * padding).coerceAtLeast(1f)
    val usableH = (canvasHeight - 2 * padding).coerceAtLeast(1f)
    val scale = minOf(usableW / w, usableH / h)
    val dx = padding - bounds.minX * scale + (usableW - w * scale) / 2
    val dy = padding - bounds.minY * scale + (usableH - h * scale) / 2
    return BoardTransform(scale, dx, dy)
}
