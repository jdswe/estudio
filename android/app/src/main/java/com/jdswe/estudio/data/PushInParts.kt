package com.jdswe.estudio.data

import com.jdswe.estudio.domain.ServiceException

/** The server keeps at most 1 MB per item (#243); JSON text this long can't fit, so it is never sent. */
internal const val MAX_ITEM_CHARS = 1_000_000

/**
 * Uploads [rows] in one request and, if the server rejects that request, one row at a time, so one row
 * it can't take (too big, say) no longer holds back the rest (#243). Returns the rows the server
 * accepted. A rejected session (401/403) and network errors are not row problems: they still throw.
 */
internal suspend fun <T> pushInParts(rows: List<T>, send: suspend (List<T>) -> Unit): List<T> {
    if (rows.isEmpty()) return emptyList()
    try {
        send(rows)
        return rows
    } catch (e: ServiceException) {
        if (!isRowRejection(e)) throw e
        if (rows.size == 1) return emptyList()
    }
    return rows.filter { row ->
        try {
            send(listOf(row)); true
        } catch (e: ServiceException) {
            if (!isRowRejection(e)) throw e
            false
        }
    }
}

/** A 4xx about the data itself (a check constraint, a bad value), not about the session. */
private fun isRowRejection(e: ServiceException): Boolean = e.status in 400..499 && e.status != 401 && e.status != 403
