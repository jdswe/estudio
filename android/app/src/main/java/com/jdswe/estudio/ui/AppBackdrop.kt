package com.jdswe.estudio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Composable
fun AppBackdrop(modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    Canvas(modifier) {
        drawRect(
            brush = Brush.radialGradient(
                colors = listOf(colors.primary.copy(alpha = 0.12f), Color.Transparent),
                center = Offset(size.width * 0.12f, size.height * 0.08f),
                radius = size.maxDimension * 0.72f,
            ),
        )
        val spacing = 44.dp.toPx()
        val grid = colors.onBackground.copy(alpha = 0.035f)
        val stroke = 0.7.dp.toPx()
        var x = 0f
        while (x <= size.width) {
            drawLine(grid, Offset(x, 0f), Offset(x, size.height), stroke)
            x += spacing
        }
        var y = 0f
        while (y <= size.height) {
            drawLine(grid, Offset(0f, y), Offset(size.width, y), stroke)
            y += spacing
        }
    }
}
