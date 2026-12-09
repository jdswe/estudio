package com.jdswe.estudio.ui.theme

import androidx.compose.ui.graphics.Color
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class AppearanceTest {
    private val darkBg = Color(0xFF09090B)
    private val lightBg = Color(0xFFFAFAFA)

    @Test fun `keys are the web's and unknown values fall back to the defaults`() {
        assertEquals(listOf("violet", "blue", "teal", "green", "orange", "pink"), Accent.entries.map { it.key })
        assertEquals(listOf("plain", "grid", "dots"), Backdrop.entries.map { it.key })
        assertEquals(Accent.Violet, Accent.fromKey("neon"))
        assertEquals(Backdrop.Dots, Backdrop.fromKey(null))
        assertEquals(Accent.Teal, Accent.fromKey("teal"))
    }

    @Test fun `every accent keeps readable contrast in light and dark mode`() {
        for (dark in listOf(true, false)) for (a in Accent.entries) {
            val bg = if (dark) darkBg else lightBg
            val c = accentColors(a, dark, bg)
            val where = "${a.key} ${if (dark) "dark" else "light"}"
            assertTrue("accent text on background: $where ${contrast(c.primary, bg)}", contrast(c.primary, bg) >= 4.5f)
            assertTrue("text on accent buttons: $where ${contrast(c.onPrimary, c.primary)}", contrast(c.onPrimary, c.primary) >= 4.5f)
            assertTrue("text on accent containers: $where ${contrast(c.onContainer, c.container)}", contrast(c.onContainer, c.container) >= 4.5f)
        }
    }

    @Test fun `the look is read from the synced settings the web writes`() {
        val data = Json.parseToJsonElement("""{"name":"Ana","theme":"dark","accent":"pink","bg":"grid","goal":8}""").jsonObject
        assertEquals(StoredLook("dark", Accent.Pink, Backdrop.Grid), readLook(data))
        val empty = readLook(Json.parseToJsonElement("""{"accent":5}""").jsonObject)
        assertNull(empty.accent); assertNull(empty.backdrop); assertNull(empty.theme)
    }

    @Test fun `saving one look key keeps the rest of the settings`() {
        val data = Json.parseToJsonElement("""{"name":"Ana","accent":"violet"}""").jsonObject
        val saved = withLook(data, "accent", "teal")
        assertEquals(JsonPrimitive("teal"), saved["accent"])
        assertEquals(JsonPrimitive("Ana"), saved["name"])
        assertEquals(Accent.Teal, readLook(saved).accent)
        assertThrows(IllegalArgumentException::class.java) { withLook(data, "name", "x") }
    }
}
