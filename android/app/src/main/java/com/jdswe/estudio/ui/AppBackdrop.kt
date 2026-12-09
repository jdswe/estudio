package com.jdswe.estudio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.jdswe.estudio.ui.theme.Backdrop
import com.jdswe.estudio.ui.theme.LocalAppearance

/** The app background, as chosen in Account (#85): plain, blueprint grid or dots, with an accent glow. */
@Composable
fun AppBackdrop(modifier: Modifier = Modifier, backdrop: Backdrop = LocalAppearance.current.backdrop) {
    val colors = MaterialTheme.colorScheme
    Canvas(modifier) {
        if (backdrop == Backdrop.Plain) return@Canvas
        drawRect(
            brush = Brush.radialGradient(
                colors = listOf(colors.primary.copy(alpha = 0.12f), Color.Transparent),
                center = Offset(size.width * 0.12f, size.height * 0.08f),
                radius = size.maxDimension * 0.72f,
            ),
        )
        when (backdrop) {
            Backdrop.Grid -> {
                val spacing = 44.dp.toPx()
                val line = colors.primary.copy(alpha = 0.07f)
                val stroke = 0.7.dp.toPx()
                var x = 0f
                while (x <= size.width) { drawLine(line, Offset(x, 0f), Offset(x, size.height), stroke); x += spacing }
                var y = 0f
                while (y <= size.height) { drawLine(line, Offset(0f, y), Offset(size.width, y), stroke); y += spacing }
            }
            Backdrop.Dots -> {
                val spacing = 22.dp.toPx()
                val dot = colors.onBackground.copy(alpha = 0.09f)
                val r = 1.1.dp.toPx()
                var y = spacing / 2
                while (y <= size.height) {
                    var x = spacing / 2
                    while (x <= size.width) { drawCircle(dot, r, Offset(x, y)); x += spacing }
                    y += spacing
                }
            }
            Backdrop.Plain -> Unit
        }
    }
}
