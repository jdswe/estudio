package com.jdswe.estudio.feature.files

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MermaidDiagramTest {
    @Test fun codeIsPassedAsOneStringLiteral() {
        val code = "graph TD\nA[\"x\"] --> B\");alert(1);//</script>\\"
        val call = mermaidCall(code, dark = true, accent = "#7C6CFF")
        assertTrue(call.startsWith("window.renderDiagram(\""))
        assertTrue(call.endsWith(", true, \"#7C6CFF\")"))
        // The first argument parses back to exactly the user's code: nothing escapes into the script.
        val literal = call.removePrefix("window.renderDiagram(").removeSuffix(", true, \"#7C6CFF\")")
        assertEquals(code, Json.parseToJsonElement(literal).jsonPrimitive.content)
    }

    @Test fun readsHeightAndClampsIt() {
        assertEquals(MermaidOutcome.Drawn(320), parseMermaidOutcome("""{"height":320}"""))
        assertEquals(MermaidOutcome.Drawn(4000), parseMermaidOutcome("""{"height":99999}"""))
        assertEquals(MermaidOutcome.Drawn(24), parseMermaidOutcome("""{"height":0}"""))
    }

    @Test fun readsErrors() {
        assertEquals(MermaidOutcome.Failed("Parse error on line 2"), parseMermaidOutcome("""{"error":"Parse error on line 2"}"""))
        assertEquals(160, (parseMermaidOutcome("""{"error":"${"x".repeat(500)}"}""") as MermaidOutcome.Failed).message.length)
    }

    @Test fun ignoresAnythingElse() {
        assertNull(parseMermaidOutcome("not json"))
        assertNull(parseMermaidOutcome("""{"other":1}"""))
        assertNull(parseMermaidOutcome("""[1,2]"""))
    }
}
