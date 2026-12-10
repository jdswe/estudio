package com.jdswe.estudio.domain

import com.jdswe.estudio.domain.Item
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FilePreviewsTest {
    @Test
    fun notebookPagesPreserveStrokesAndClampCoordinates() {
        val pages = parseNotebookPages(
            """[{"s":[{"t":"pen","c":"#2563eb","w":4,"p":[10,20,5,900,1200,8]}]}]""",
        )

        assertEquals(1, pages?.size)
        assertEquals(1, pages?.first()?.strokes?.size)
        assertEquals("#2563eb", pages?.first()?.strokes?.first()?.color)
        assertEquals(820f, pages?.first()?.strokes?.first()?.points?.last()?.x)
        assertEquals(1160f, pages?.first()?.strokes?.first()?.points?.last()?.y)
    }

    @Test
    fun invalidNotebookSourceReturnsFallbackSignal() {
        assertNull(parseNotebookPages("not json"))
        assertNull(parseNotebookPages("""{"s":[]}"""))
        assertNull(parseNotebookPages("""[{}]"""))
        assertTrue(parseNotebookPages("[]").orEmpty().isEmpty())
    }

    @Test
    fun mapsDiagramAndNotebookMetadataWithoutChangingSharedData() {
        val diagram = Item(
            "diagram-id",
            "diagram",
            buildJsonObject { put("title", "Flow"); put("type", "flow"); put("code", "flowchart TD\nA-->B") },
            "2026-12-01",
        ).toNote()
        val notebook = Item(
            "notebook-id",
            "notebook",
            buildJsonObject {
                put("title", "Notes")
                put("paper", "grid")
                put("pages", Json.parseToJsonElement("""[{"s":[]}]"""))
            },
            "2026-12-01",
        ).toNote()

        assertEquals("flow", diagram.type)
        assertEquals("flowchart TD\nA-->B", diagram.body)
        assertEquals("grid", notebook.paper)
        assertEquals("""[{"s":[]}]""", notebook.body)
    }
}
