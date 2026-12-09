package com.jdswe.estudio.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.unit.dp

// Same palette as the web design tokens (web/styles.css).
object Palette {
    val Accent = Color(0xFF7C6CFF)
    val AccentLight = Color(0xFF7F56D9)
    val Ok = Color(0xFF17B26A)
    val Bad = Color(0xFFF04438)
    val Warn = Color(0xFFF79009)
    val Blue = Color(0xFF2E90FA)
    val Mentor = Color(0xFFF5B46A)
}

private val Dark = darkColorScheme(
    primary = Palette.Accent,
    onPrimary = Color.White,
    background = Color(0xFF09090B),
    onBackground = Color(0xFFECECF1),
    surface = Color(0xFF111114),
    onSurface = Color(0xFFECECF1),
    surfaceVariant = Color(0xFF18181C),
    onSurfaceVariant = Color(0xFFB4B4BD),
    outline = Color(0xFF232329),
    outlineVariant = Color(0xFF2E2E36),
    error = Palette.Bad,
    primaryContainer = Color(0xFF221E3D),
    onPrimaryContainer = Color(0xFFD9D4FF),
)

private val Light = lightColorScheme(
    primary = Palette.AccentLight,
    onPrimary = Color.White,
    background = Color(0xFFFAFAFA),
    onBackground = Color(0xFF181D27),
    surface = Color.White,
    onSurface = Color(0xFF181D27),
    surfaceVariant = Color(0xFFF5F5F5),
    onSurfaceVariant = Color(0xFF414651),
    outline = Color(0xFFE9EAEB),
    outlineVariant = Color(0xFFD5D7DA),
    error = Palette.Bad,
    primaryContainer = Color(0xFFF4EBFF),
    onPrimaryContainer = Color(0xFF53389E),
)

@Composable
fun EstudioTheme(dark: Boolean = isSystemInDarkTheme(), accent: Accent = Accent.Violet, content: @Composable () -> Unit) {
    val base = if (dark) Dark else Light
    val c = accentColors(accent, dark, base.background)
    MaterialTheme(
        colorScheme = base.copy(primary = c.primary, onPrimary = c.onPrimary, primaryContainer = c.container, onPrimaryContainer = c.onContainer),
        shapes = Shapes(
            small = RoundedCornerShape(10.dp),
            medium = RoundedCornerShape(14.dp),
            large = RoundedCornerShape(20.dp),
        ),
        content = content,
    )
}
