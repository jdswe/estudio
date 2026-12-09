package com.jdswe.estudio.feature.files

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.sp
import androidx.core.graphics.toColorInt
import com.jdswe.estudio.domain.BoardElement
import com.jdswe.estudio.domain.BoardTransform
import com.jdswe.estudio.domain.boardBounds
import com.jdswe.estudio.domain.fitBoard
import com.jdswe.estudio.domain.parseBoardScene
import kotlin.math.roundToInt

/**
 * Read-only view of an Excalidraw scene (the board item's `scene` JSON):
 * shapes on a Canvas, text as composables so it uses the real font.
 */
@Composable
fun BoardView(scene: String, modifier: Modifier = Modifier) {
    val elements = remember(scene) { parseBoardScene(scene) }
    val measurer = rememberTextMeasurer()
    val density = LocalDensity.current
    val textStyle = MaterialTheme.typography.bodyMedium
    val fallback = MaterialTheme.colorScheme.onSurface
    BoxWithConstraints(modifier) {
        val width = constraints.maxWidth.toFloat()
        val height = constraints.maxHeight.toFloat()
        val transform = remember(elements, width, height) {
            boardBounds(elements)?.let { fitBoard(it, width, height, 24f) } ?: BoardTransform(1f, 0f, 0f)
        }
        Canvas(Modifier.fillMaxSize()) {
            elements.forEach { drawElement(it, transform, measurer, textStyle, fallback) }
        }
        elements.filter { it.type == "text" && it.text.isNotBlank() }.forEach { el ->
            val size = el.fontSize * transform.scale
            Text(
                el.text,
                Modifier.offset { IntOffset(transform.px(el.x).roundToInt(), transform.py(el.y).roundToInt()) },
                fontSize = with(density) { (size / (this.density * this.fontScale)).sp },
                color = colorOf(el.stroke, fallback),
            )
        }
    }
}

private fun colorOf(hex: String, fallback: Color = Color.Unspecified): Color = when {
    hex.isBlank() || hex == "transparent" -> Color.Transparent
    hex.startsWith("#") -> runCatching { Color(hex.toColorInt()) }.getOrDefault(fallback)
    else -> fallback
}

private fun DrawScope.drawElement(el: BoardElement, t: BoardTransform, measurer: TextMeasurer, style: TextStyle, fallback: Color) {
    if (el.type == "text") return
    val stroke = colorOf(el.stroke, fallback)
    val fill = colorOf(el.fill)
    val strokeWidth = (el.strokeWidth * t.scale).coerceAtLeast(1f)
    val left = t.px(el.x)
    val top = t.py(el.y)
    val w = el.width * t.scale
    val h = el.height * t.scale
    rotate(degrees = Math.toDegrees(el.angle.toDouble()).toFloat(), pivot = Offset(left + w / 2, top + h / 2)) {
        when (el.type) {
            "rectangle" -> {
                if (fill != Color.Transparent) drawRect(fill, Offset(left, top), Size(w, h))
                drawRect(stroke, Offset(left, top), Size(w, h), style = Stroke(strokeWidth))
            }
            "ellipse" -> {
                if (fill != Color.Transparent) drawOval(fill, Offset(left, top), Size(w, h))
                drawOval(stroke, Offset(left, top), Size(w, h), style = Stroke(strokeWidth))
            }
            "diamond" -> {
                val path = Path().apply {
                    moveTo(left + w / 2, top); lineTo(left + w, top + h / 2)
                    lineTo(left + w / 2, top + h); lineTo(left, top + h / 2); close()
                }
                if (fill != Color.Transparent) drawPath(path, fill)
                drawPath(path, stroke, style = Stroke(strokeWidth))
            }
            "line", "arrow", "freedraw" -> {
                if (el.points.size < 2) return@rotate
                val path = Path()
                el.points.forEachIndexed { i, (px, py) ->
                    val x = t.px(el.x + px)
                    val y = t.py(el.y + py)
                    if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
                }
                drawPath(path, stroke, style = Stroke(strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
                if (el.type == "arrow") {
                    val (ax, ay) = el.points[el.points.size - 2]
                    val (bx, by) = el.points.last()
                    val end = Offset(t.px(el.x + bx), t.py(el.y + by))
                    val from = Offset(t.px(el.x + ax), t.py(el.y + ay))
                    val dir = (end - from).let { it / (it.getDistance().coerceAtLeast(1f)) }
                    val normal = Offset(-dir.y, dir.x)
                    val head = 10f * t.scale
                    val p1 = end - dir * head + normal * head * 0.5f
                    val p2 = end - dir * head - normal * head * 0.5f
                    val arrow = Path().apply { moveTo(end.x, end.y); lineTo(p1.x, p1.y); moveTo(end.x, end.y); lineTo(p2.x, p2.y) }
                    drawPath(arrow, stroke, style = Stroke(strokeWidth, cap = StrokeCap.Round))
                }
            }
        }
    }
}
