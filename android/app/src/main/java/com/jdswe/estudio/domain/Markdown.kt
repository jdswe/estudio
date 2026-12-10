package com.jdswe.estudio.domain

/** One block of a Markdown document, as the Android preview renders it. */
sealed interface MdBlock {
    data class Heading(val level: Int, val text: String) : MdBlock
    data class Paragraph(val text: String) : MdBlock
    data class Bullet(val text: String, val marker: String = "•") : MdBlock
    data class Todo(val text: String, val done: Boolean) : MdBlock
    data class Quote(val text: String) : MdBlock
    /** A fenced block; [lang] is the word after the opening fence ("mermaid", "kotlin"...), lowercase, or "". */
    data class Code(val text: String, val lang: String = "") : MdBlock
    data class Table(val header: List<String>, val rows: List<List<String>>) : MdBlock
    data object Rule : MdBlock
}

private val HEADING = Regex("""^(#{1,6})\s+(.*)$""")
private val TODO = Regex("""^[-*+]\s+\[([ xX])]\s+(.*)$""")
private val BULLET = Regex("""^[-*+]\s+(.*)$""")
private val ORDERED = Regex("""^(\d+)[.)]\s+(.*)$""")
private val RULE = Regex("""^\s*([-*_])(\s*\1){2,}\s*$""")
private val TABLE_SEP = Regex("""^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$""")

private fun isBlockStart(line: String): Boolean {
    val t = line.trim()
    return t.startsWith("```") || t.startsWith("|") || t.startsWith(">") ||
        HEADING.matches(t) || RULE.matches(t) || TODO.matches(t) || BULLET.matches(t) || ORDERED.matches(t)
}

private fun cells(line: String): List<String> = line.trim().trim('|').split('|').map { it.trim() }

/** Splits Markdown into the blocks the preview draws. Never throws: unknown lines are paragraphs. */
fun parseMarkdown(source: String): List<MdBlock> {
    val lines = source.replace("\r\n", "\n").replace('\r', '\n').split('\n')
    val out = mutableListOf<MdBlock>()
    var i = 0
    while (i < lines.size) {
        val line = lines[i]
        val t = line.trim()
        when {
            t.startsWith("```") -> {
                val lang = t.removePrefix("```").trim().substringBefore(' ').lowercase()
                val code = mutableListOf<String>()
                i++
                while (i < lines.size && !lines[i].trim().startsWith("```")) { code += lines[i]; i++ }
                if (i < lines.size) i++
                out += MdBlock.Code(code.joinToString("\n"), lang)
            }
            t.isEmpty() -> i++
            t.startsWith("|") && i + 1 < lines.size && TABLE_SEP.matches(lines[i + 1].trim()) -> {
                val header = cells(line)
                i += 2
                val rows = mutableListOf<List<String>>()
                while (i < lines.size && lines[i].trim().startsWith("|")) { rows += cells(lines[i]); i++ }
                out += MdBlock.Table(header, rows)
            }
            HEADING.matches(t) -> {
                val m = HEADING.find(t)!!
                out += MdBlock.Heading(m.groupValues[1].length, m.groupValues[2].trim())
                i++
            }
            RULE.matches(t) -> { out += MdBlock.Rule; i++ }
            TODO.matches(t) -> {
                val m = TODO.find(t)!!
                out += MdBlock.Todo(m.groupValues[2].trim(), m.groupValues[1].equals("x", true))
                i++
            }
            BULLET.matches(t) -> { out += MdBlock.Bullet(BULLET.find(t)!!.groupValues[1].trim()); i++ }
            ORDERED.matches(t) -> {
                val m = ORDERED.find(t)!!
                out += MdBlock.Bullet(m.groupValues[2].trim(), m.groupValues[1] + ".")
                i++
            }
            t.startsWith(">") -> { out += MdBlock.Quote(t.trimStart('>').trim()); i++ }
            else -> {
                val p = mutableListOf(t)
                i++
                while (i < lines.size && lines[i].isNotBlank() && !isBlockStart(lines[i])) { p += lines[i].trim(); i++ }
                out += MdBlock.Paragraph(p.joinToString(" "))
            }
        }
    }
    return out
}
