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
    fun parsesLabeledFlowchartNodesAndRelationships() {
        val preview = parseDiagramPreview(
            "flow",
            """
                flowchart TD
                A[Start] --> B{Has tasks?}
                B -- Yes --> C[Pick a task]
            """.trimIndent(),
        )!!

        assertEquals(listOf("Start", "Has tasks?", "Pick a task"), preview.nodes.map { it.label })
        assertEquals(2, preview.links.size)
        assertEquals("Yes", preview.links.last().label)
    }


    @Test
    fun parsesPipeLabelsAndStateAliases() {
        val flow = parseDiagramPreview(
            "flow",
            """
                flowchart LR
                A[Start] -->|yes| B[Done]
            """.trimIndent(),
        )!!
        assertEquals("yes", flow.links.single().label)

        val state = parseDiagramPreview(
            "state",
            """
                stateDiagram-v2
                state "Loading data" as LD
                [*] --> LD
            """.trimIndent(),
        )!!
        assertEquals("Loading data", state.nodes.first { it.id == "LD" }.label)
    }


    @Test
    fun keepsStandaloneNodesAndDoesNotHardcodeEnglish() {
        val preview = parseDiagramPreview("state", "stateDiagram-v2\n[*] --> Activo\nActivo --> [*]\nFin[End]")!!

        assertEquals("End", preview.nodes.last().label)
        assertEquals("[*]", preview.nodes.first().label)
    }


    @Test
    fun parsesClassMembers() {
        val preview = parseDiagramPreview(
            "klass",
            """
                classDiagram
                class Usuario {
                +String nombre
                +login()
                }
                Usuario --> Curso
            """.trimIndent(),
        )!!

        assertEquals(listOf("+String nombre", "+login()"), preview.nodes.first { it.id == "Usuario" }.details)
    }

    @Test
    fun parsesSequenceDiagramParticipantsAndMessages() {
        val preview = parseDiagramPreview(
            "sequence",
            """
                sequenceDiagram
                participant U as User
                participant API
                U->>API: Sign in
            """.trimIndent(),
        )!!

        assertEquals(listOf("User", "API"), preview.nodes.map { it.label })
        assertEquals("Sign in", preview.links.single().label)
    }

    @Test
    fun parsesEntityAndClassRelationships() {
        val er = parseDiagramPreview("er", "erDiagram\nESTUDIANTE ||--o{ INSCRIPCION : hace")!!
        val classDiagram = parseDiagramPreview(
            "klass",
            """
                classDiagram
                Usuario <|-- Estudiante
                Estudiante "*" --> "*" Curso : inscribe
            """.trimIndent(),
        )!!

        assertEquals(listOf("ESTUDIANTE", "INSCRIPCION"), er.nodes.map { it.label })
        assertEquals(listOf("Usuario", "Estudiante", "Curso"), classDiagram.nodes.map { it.label })
        assertEquals("* * inscribe", classDiagram.links.last().label)
    }

    @Test
    fun parsesGanttTasksAndDependencies() {
        val preview = parseDiagramPreview(
            "gantt",
            """
                gantt
                section Design
                Requirements :a1, 2026-12-01, 4d
                Model :a2, after a1, 3d
            """.trimIndent(),
        )!!

        assertEquals(listOf("Start", "Requirements", "Model"), preview.nodes.map { it.label })
        assertEquals("[*]", preview.links.first().from)
        assertEquals("a1", preview.links.last().from)
        assertEquals("Design", preview.links.last().label)
    }

    @Test
    fun unsupportedOrMalformedDiagramSourceReturnsFallbackSignal() {
        assertNull(parseDiagramPreview("gantt", "gantt\n  title Project"))
        assertNull(parseDiagramPreview("flow", ""))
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
