package com.jdswe.estudio.ui

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale

internal enum class BitMood { Idle, Happy, Worried }

/** Uses the same 120-unit viewport and silhouette as botSVG on the web. */
@Composable
internal fun Bit(mood: BitMood, modifier: Modifier = Modifier, waving: Boolean = false) {
    val cycle = rememberInfiniteTransition(label = "Bit")
    val eyeHeight by cycle.animateFloat(
        initialValue = 14f, targetValue = 14f,
        animationSpec = infiniteRepeatable(keyframes {
            durationMillis = 3200
            14f at 0
            14f at 2930
            2f at 3020
            14f at 3130
        }), label = "blink",
    )
    val waveAngle by cycle.animateFloat(
        initialValue = if (waving) -18f else 0f,
        targetValue = if (waving) 18f else 0f,
        animationSpec = infiniteRepeatable(tween(360, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "wave",
    )
    val violet = Color(0xFF7C6CFF)
    val lilac = Color(0xFFC4B5FD)
    val pink = Color(0xFFF0ABFC)
    Canvas(modifier) {
        scale(size.minDimension / 120f, pivot = Offset.Zero) {
            drawOval(Color.Black.copy(alpha = .25f), Offset(32f, 108f), Size(56f, 8f))
            drawLine(violet, Offset(60f, 22f), Offset(60f, 11f), 3f, StrokeCap.Round)
            drawCircle(pink, 5f, Offset(60f, 8f))
            drawRoundRect(
                Brush.linearGradient(listOf(lilac, violet, pink), Offset(16f, 22f), Offset(104f, 94f)),
                Offset(16f, 22f), Size(88f, 72f), CornerRadius(26f),
            )
            drawRoundRect(Color(0xFF12101F), Offset(26f, 33f), Size(68f, 48f), CornerRadius(16f))
            for (x in listOf(40f, 70f)) {
                when (mood) {
                    BitMood.Idle -> drawRoundRect(Color(0xFFEDE9FE), Offset(x, 54f - eyeHeight / 2), Size(10f, eyeHeight), CornerRadius(5f))
                    BitMood.Happy -> drawPath(Path().apply {
                        moveTo(x - 1, 57f); lineTo(x + 5, 50f); lineTo(x + 11, 57f)
                    }, Color(0xFF86EFAC), style = Stroke(4f, cap = StrokeCap.Round, join = StrokeJoin.Round))
                    BitMood.Worried -> drawLine(lilac, Offset(x, if (x == 40f) 55f else 50f),
                        Offset(x + 10, if (x == 40f) 50f else 55f), 4f, StrokeCap.Round)
                }
            }
            val mouth = Path().apply {
                moveTo(52f, 68f)
                quadraticTo(60f, when (mood) { BitMood.Happy -> 76f; BitMood.Worried -> 70f; BitMood.Idle -> 73f }, 68f, 68f)
                if (mood == BitMood.Happy) close()
            }
            if (mood == BitMood.Happy) drawPath(mouth, pink)
            else drawPath(mouth, lilac, style = Stroke(3f, cap = StrokeCap.Round))
            // Headset from botSVG: headband, ear cups and the violet inner pads (always on, like the web).
            drawArc(Color(0xFFE4E4E7), 180f, 180f, false, topLeft = Offset(14f, 12f), size = Size(92f, 92f), style = Stroke(4f))
            for (x in listOf(8f, 100f)) drawRoundRect(Color(0xFFE4E4E7), Offset(x, 50f), Size(12f, 22f), CornerRadius(5f))
            for (x in listOf(8f, 104f)) drawRoundRect(Color(0xFF5B4FD6), Offset(x, 52f), Size(8f, 16f), CornerRadius(4f))
            if (waving) rotate(waveAngle, pivot = Offset(98f, 78f)) {
                drawLine(violet, Offset(97f, 80f), Offset(108f, 72f), 4f, StrokeCap.Round)
                drawCircle(pink, 6f, Offset(112f, 66f))
            }
        }
    }
}
