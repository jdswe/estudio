package com.jdswe.estudio.feature.files

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.toColorInt
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.NotebookPage
import com.jdswe.estudio.domain.NotebookStroke
import com.jdswe.estudio.domain.parseNotebookPages

private const val PAGE_WIDTH = 820f
private const val PAGE_HEIGHT = 1160f

@Composable
fun NotebookPreview(source: String, paper: String) {
    val pages = remember(source) { parseNotebookPages(source) }
    if (pages == null) {
        Text(source, fontFamily = FontFamily.Monospace, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        return
    }

    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        (pages.ifEmpty { listOf(NotebookPage(emptyList())) }).forEach { page ->
            NotebookPageView(page, paper)
        }
    }
}

@Composable
private fun NotebookPageView(page: NotebookPage, paper: String) {
    Box(
        Modifier.fillMaxWidth().aspectRatio(PAGE_WIDTH / PAGE_HEIGHT)
            .clip(RoundedCornerShape(8.dp))
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(8.dp)),
    ) {
        Canvas(Modifier.fillMaxSize()) {
            drawRect(Color(0xFFFFFDF8))
            val scaleX = size.width / PAGE_WIDTH
            val scaleY = size.height / PAGE_HEIGHT
            val unit = 32f
            val ruleColor = Color(0x47708CC8)
            when (paper) {
                "lined" -> {
                    var y = unit * 3f
                    while (y < PAGE_HEIGHT) {
                        drawLine(ruleColor, Offset(0f, y * scaleY), Offset(size.width, y * scaleY), 1f)
                        y += unit
                    }
                    drawLine(
                        Color(0x55DC3C3C),
                        Offset(unit * 2.5f * scaleX, 0f),
                        Offset(unit * 2.5f * scaleX, size.height),
                        1f,
                    )
                }
                "grid" -> {
                    var x = unit
                    while (x < PAGE_WIDTH) {
                        drawLine(ruleColor, Offset(x * scaleX, 0f), Offset(x * scaleX, size.height), 1f)
                        x += unit
                    }
                    var y = unit
                    while (y < PAGE_HEIGHT) {
                        drawLine(ruleColor, Offset(0f, y * scaleY), Offset(size.width, y * scaleY), 1f)
                        y += unit
                    }
                }
                "dots" -> {
                    var y = unit
                    while (y < PAGE_HEIGHT) {
                        var x = unit
                        while (x < PAGE_WIDTH) {
                            drawCircle(Color(0x59708CC8), 1.3f * scaleX, Offset(x * scaleX, y * scaleY))
                            x += unit
                        }
                        y += unit
                    }
                }
            }
            page.strokes.forEach { drawNotebookStroke(it, scaleX, scaleY) }
        }
    }
}

private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawNotebookStroke(
    stroke: NotebookStroke,
    scaleX: Float,
    scaleY: Float,
) {
    val color = runCatching { Color(stroke.color.toColorInt()) }.getOrDefault(Color(0xFF18181B))
    val width = (stroke.width * scaleX * if (stroke.highlighter) 7f else 1f).coerceAtLeast(1f)
    val ink = if (stroke.highlighter) color.copy(alpha = 0.32f) else color
    val points = stroke.points.map { Offset(it.x * scaleX, it.y * scaleY) }
    if (points.size == 1) {
        drawCircle(ink, width * 0.6f, points.first())
    } else {
        points.zipWithNext().forEach { (start, end) ->
            drawLine(ink, start, end, width, cap = if (stroke.highlighter) StrokeCap.Square else StrokeCap.Round)
        }
    }
}

/**
 * A diagram note, drawn by Mermaid like on the web (#134). When Mermaid can't draw it, the reason
 * and the source are shown instead, never a blank screen.
 */
@Composable
fun DiagramPreview(source: String) {
    var error by remember(source) { mutableStateOf(if (source.isBlank()) "" else null) }
    val failed = error
    if (failed == null) {
        MermaidDiagram(source, onFailed = { error = it })
        return
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (failed.isNotBlank()) {
            Text(stringResource(R.string.files_diagram_error, failed), color = MaterialTheme.colorScheme.error, fontSize = 13.sp)
        }
        Text(
            source,
            fontFamily = FontFamily.Monospace,
            fontSize = 13.sp,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp))
                .background(MaterialTheme.colorScheme.surfaceVariant)
                .padding(10.dp),
        )
    }
}
