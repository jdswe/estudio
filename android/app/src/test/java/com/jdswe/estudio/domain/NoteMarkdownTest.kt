package com.jdswe.estudio.domain

import org.junit.Assert.assertEquals
import org.junit.Test

class NoteMarkdownTest {
    @Test
    fun removesOnlyMatchingFirstHeadingAndFollowingBlankLines() {
        val body = "\r\n## How to Learn C# ##\r\n\r\nThe first section."

        assertEquals(
            "The first section.",
            withoutDuplicateTitleHeading(body, " how to   learn c#.MD "),
        )
    }

    @Test
    fun keepsDifferentHeadingAndDoesNotChangeStoredBody() {
        val body = "# First topic\n\nContent"

        assertEquals(body, withoutDuplicateTitleHeading(body, "File name"))
        assertEquals(body, withoutDuplicateTitleHeading(body, ""))
    }
}
