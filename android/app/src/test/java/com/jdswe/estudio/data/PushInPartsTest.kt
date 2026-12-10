package com.jdswe.estudio.data

import com.jdswe.estudio.domain.ServiceException
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import java.io.IOException

/** #243: one row the server rejects must not hold back the others. */
class PushInPartsTest {
    private val tooBig = ServiceException("violates check constraint \"items_data_size\"", 400, "23514")

    /** A fake server that rejects any request containing one of [bad] with [error]. */
    private fun server(bad: Set<String>, error: Exception = tooBig): Pair<MutableList<List<String>>, suspend (List<String>) -> Unit> {
        val calls = mutableListOf<List<String>>()
        return calls to { rows: List<String> -> calls += rows; if (rows.any { it in bad }) throw error }
    }

    @Test fun `all rows accepted in one request`() = runBlocking {
        val (calls, send) = server(emptySet())
        assertEquals(listOf("a", "b"), pushInParts(listOf("a", "b"), send))
        assertEquals(1, calls.size)
    }

    @Test fun `a rejected row is retried alone and the rest still upload`() = runBlocking {
        val (calls, send) = server(setOf("big"))
        assertEquals(listOf("a", "c"), pushInParts(listOf("a", "big", "c"), send))
        assertEquals(listOf(listOf("a", "big", "c"), listOf("a"), listOf("big"), listOf("c")), calls)
    }

    @Test fun `a single rejected row gives nothing accepted, without throwing`() = runBlocking {
        val (_, send) = server(setOf("big"))
        assertEquals(emptyList<String>(), pushInParts(listOf("big"), send))
    }

    @Test fun `an expired session still throws`() {
        val (_, send) = server(setOf("a"), ServiceException("JWT expired", 401))
        assertThrows(ServiceException::class.java) { runBlocking { pushInParts(listOf("a", "b"), send) } }
    }

    @Test fun `network errors still throw`() {
        val (_, send) = server(setOf("a"), IOException("offline"))
        assertThrows(IOException::class.java) { runBlocking { pushInParts(listOf("a", "b"), send) } }
    }

    @Test fun `nothing to send makes no request`() = runBlocking {
        val (calls, send) = server(emptySet())
        assertEquals(emptyList<String>(), pushInParts(emptyList(), send))
        assertEquals(0, calls.size)
    }
}
