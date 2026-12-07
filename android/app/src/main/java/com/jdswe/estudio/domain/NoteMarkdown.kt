package com.jdswe.estudio.domain

import java.util.Locale

private val noteHeading = Regex("""^\s{0,3}#{1,2}\s+(.+?)(?:\s+#+)?\s*$""")

fun withoutDuplicateTitleHeading(body: String, title: String): String {
    if (title.isBlank()) return body

    val lines = body.replace("\r\n", "\n").replace('\r', '\n').split('\n')
    val firstContentLine = lines.indexOfFirst { it.isNotBlank() }
    if (firstContentLine < 0) return body

    val heading = noteHeading.matchEntire(lines[firstContentLine])?.groupValues?.get(1) ?: return body
    if (titleKey(heading) != titleKey(title)) return body

    var contentStart = firstContentLine + 1
    while (contentStart < lines.size && lines[contentStart].isBlank()) contentStart++
    return lines.drop(contentStart).joinToString("\n")
}

private fun titleKey(value: String): String {
    val title = value.trim().let { if (it.endsWith(".md", ignoreCase = true)) it.dropLast(3) else it }
    return title.trim().replace(Regex("\\s+"), " ").lowercase(Locale.ROOT)
}
