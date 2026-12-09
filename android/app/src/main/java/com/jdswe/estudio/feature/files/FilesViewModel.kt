package com.jdswe.estudio.feature.files

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.toFolder
import com.jdswe.estudio.domain.toNote
import com.jdswe.estudio.domain.parseNotebookPages
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** Files: folders, documents and a simple note editor, all offline first. */
class FilesViewModel(private val repo: Repository) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val folders = stateOf(repo.observe("folder").map { l -> l.map { it.toFolder() }.sortedBy { it.name.lowercase() } }, emptyList())
    val docs = stateOf(
        combine(repo.observe("note"), repo.observe("board"), repo.observe("diagram"), repo.observe("notebook")) { a, b, c, d ->
            (a + b + c + d).map { it.toNote() }.sortedByDescending { it.updatedAt }
        },
        emptyList(),
    )

    private val _openId = MutableStateFlow<String?>(null)
    val openId = _openId.asStateFlow()

    fun open(id: String) { _openId.value = id }
    fun close() { _openId.value = null }

    fun save(noteId: String, title: String, body: String, kind: String) = viewModelScope.launch {
        val source = when (kind) {
            "diagram" -> "code" to JsonPrimitive(body)
            "notebook" -> {
                if (parseNotebookPages(body) == null) return@launch
                "pages" to Json.parseToJsonElement(body)
            }
            else -> "body" to JsonPrimitive(body)
        }
        repo.patch(noteId, mapOf("title" to JsonPrimitive(title.trim()), source.first to source.second))
        repo.sync()
    }

    fun create(folder: String) = viewModelScope.launch {
        val id = repo.put("note", buildJsonObject {
            put("title", ""); put("body", ""); put("folder", folder); put("project", ""); put("pinned", false)
        })
        repo.sync()
        _openId.value = id
    }
}
