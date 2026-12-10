package com.jdswe.estudio.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class MarkdownBlocksTest {
    @Test
    fun headingsKeepTheirLevel() {
        val blocks = parseMarkdown("# Title\n## Section\n###### Small")
        assertEquals(listOf(MdBlock.Heading(1, "Title"), MdBlock.Heading(2, "Section"), MdBlock.Heading(6, "Small")), blocks)
    }

    @Test
    fun listsAndTodos() {
        val blocks = parseMarkdown("- one\n* two\n- [x] done\n- [ ] pending\n1. first")
        assertEquals(
            listOf(
                MdBlock.Bullet("one"), MdBlock.Bullet("two"),
                MdBlock.Todo("done", true), MdBlock.Todo("pending", false),
                MdBlock.Bullet("first", "1."),
            ),
            blocks,
        )
    }

    @Test
    fun tablesNeedTheSeparatorRow() {
        val md = "| Concept | What |\n| --- | --- |\n| Integral | Area |\n| Limit | Approach |"
        assertEquals(MdBlock.Table(listOf("Concept", "What"), listOf(listOf("Integral", "Area"), listOf("Limit", "Approach"))), parseMarkdown(md).single())
    }

    @Test
    fun aPipeLineWithoutSeparatorIsAParagraph() {
        assertEquals(listOf(MdBlock.Paragraph("| not | a table |")), parseMarkdown("| not | a table |"))
    }

    @Test
    fun codeFencesKeepTheirContent() {
        val blocks = parseMarkdown("before\n```\n# not a heading\nx = 1\n```\nafter")
        assertEquals(
            listOf(MdBlock.Paragraph("before"), MdBlock.Code("# not a heading\nx = 1"), MdBlock.Paragraph("after")),
            blocks,
        )
    }

    @Test
    fun paragraphsJoinWrappedLinesUntilABlockStarts() {
        val blocks = parseMarkdown("one line\nsecond line\n\n- item")
        assertEquals(listOf(MdBlock.Paragraph("one line second line"), MdBlock.Bullet("item")), blocks)
    }

    @Test
    fun quoteAndRule() {
        assertEquals(listOf(MdBlock.Quote("quoted"), MdBlock.Rule), parseMarkdown("> quoted\n---"))
    }

    @Test fun fenceKeepsItsLanguage() {
        assertEquals(
            listOf(MdBlock.Code("graph TD\nA --> B", "mermaid"), MdBlock.Code("x = 1", "")),
            parseMarkdown("```Mermaid\ngraph TD\nA --> B\n```\n```\nx = 1\n```"),
        )
    }
}
