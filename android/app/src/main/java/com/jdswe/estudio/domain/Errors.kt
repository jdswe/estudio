package com.jdswe.estudio.domain

/** The server refused a request: [status] is the HTTP status, [code] the error code when it sent one. */
open class ServiceException(message: String, val status: Int, val code: String? = null) : Exception(message)

/** Signing out or switching accounts would drop edits the server hasn't received yet. */
class PendingAccountEditsException : Exception()
