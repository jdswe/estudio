package com.jdswe.estudio.ui.theme

import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.luminance

/**
 * The web's accent colors (#85), keyed as the web stores them in the synced settings.
 * Dark mode uses the web's colors; light mode uses darker shades of the same hue so text
 * in the accent color stays readable on a light background (at least 4.5:1).
 */
enum class Accent(val key: String, val dark: Color, val light: Color) {
    Violet("violet", Color(0xFF7C6CFF), Color(0xFF7F56D9)),
    Blue("blue", Color(0xFF3B82F6), Color(0xFF2563EB)),
    Teal("teal", Color(0xFF14B8A6), Color(0xFF0F766E)),
    Green("green", Color(0xFF22C55E), Color(0xFF15803D)),
    Orange("orange", Color(0xFFF97316), Color(0xFFC2410C)),
    Pink("pink", Color(0xFFEC4899), Color(0xFFBE185D));

    companion object {
        fun fromKey(key: String?): Accent = entries.firstOrNull { it.key == key } ?: Violet
    }
}

/** The web's backgrounds: plain, the blueprint grid and dots (the default). */
enum class Backdrop(val key: String) {
    Plain("plain"), Grid("grid"), Dots("dots");

    companion object {
        fun fromKey(key: String?): Backdrop = entries.firstOrNull { it.key == key } ?: Dots
    }
}

/** What the screens need to show and change the look; provided once at the root. */
data class Appearance(
    val accent: Accent = Accent.Violet,
    val backdrop: Backdrop = Backdrop.Dots,
    val setAccent: (Accent) -> Unit = {},
    val setBackdrop: (Backdrop) -> Unit = {},
)

val LocalAppearance = staticCompositionLocalOf { Appearance() }

/** WCAG contrast ratio between two colors (1 to 21). */
fun contrast(a: Color, b: Color): Float {
    val (hi, lo) = listOf(a.luminance(), b.luminance()).sortedDescending()
    return (hi + 0.05f) / (lo + 0.05f)
}

/** White or near-black, whichever reads better on [background]. */
fun readableOn(background: Color, dark: Color = Color(0xFF0B0B0F)): Color =
    if (contrast(Color.White, background) >= contrast(dark, background)) Color.White else dark

internal data class AccentColors(val primary: Color, val onPrimary: Color, val container: Color, val onContainer: Color)

internal fun accentColors(accent: Accent, darkTheme: Boolean, background: Color): AccentColors {
    val primary = if (darkTheme) accent.dark else accent.light
    val container = lerp(background, primary, if (darkTheme) 0.2f else 0.12f)
    val onContainer = if (darkTheme) lerp(primary, Color.White, 0.6f) else lerp(primary, Color.Black, 0.35f)
    return AccentColors(primary, readableOn(primary), container, onContainer)
}

/** The look as stored in the synced setting item; null where the item has no value yet. */
data class StoredLook(val theme: String?, val accent: Accent?, val backdrop: Backdrop?)

fun readLook(data: kotlinx.serialization.json.JsonObject): StoredLook {
    fun text(k: String) = (data[k] as? kotlinx.serialization.json.JsonPrimitive)?.takeIf { it.isString }?.content
    return StoredLook(text("theme"), text("accent")?.let(Accent::fromKey), text("bg")?.let(Backdrop::fromKey))
}

/** [data] with one look key changed; everything else in the setting item is kept. */
fun withLook(data: kotlinx.serialization.json.JsonObject, key: String, value: String): kotlinx.serialization.json.JsonObject {
    require(key in setOf("theme", "accent", "bg")) { "not a look key: $key" }
    return kotlinx.serialization.json.JsonObject(data + (key to kotlinx.serialization.json.JsonPrimitive(value)))
}
