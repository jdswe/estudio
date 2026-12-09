package com.jdswe.estudio.feature.projects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.toProject
import com.jdswe.estudio.domain.toTask
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.time.Instant

/** Projects: the boards and the tasks that point to each one. */
class ProjectsViewModel(private val repo: Repository) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val projects = stateOf(repo.observe("project").map { l -> l.map { it.toProject() }.sortedBy { it.name.lowercase() } }, emptyList())
    val tasks = stateOf(repo.observe("task").map { l -> l.map { it.toTask() } }, emptyList())

    private val _openId = MutableStateFlow<String?>(null)
    val openId = _openId.asStateFlow()
    private val _confirmDelete = MutableStateFlow<String?>(null)
    val confirmDelete = _confirmDelete.asStateFlow()

    fun open(id: String) { _openId.value = id }
    fun close() { _openId.value = null }
    fun askDelete(id: String) { _confirmDelete.value = id }
    fun cancelDelete() { _confirmDelete.value = null }

    fun toggleTask(t: Task) = viewModelScope.launch {
        val done = !t.done
        repo.patch(
            t.id,
            mapOf(
                "done" to JsonPrimitive(done), "status" to JsonPrimitive(if (done) "done" else "todo"),
                "doneAt" to JsonPrimitive(if (done) Instant.now().toString() else ""),
            ),
        )
        repo.sync()
    }

    fun create(name: String, desc: String) = viewModelScope.launch {
        val id = repo.put("project", buildJsonObject {
            put("name", name.trim()); put("desc", desc.trim()); put("color", "#7c6cff")
        })
        repo.sync()
        _openId.value = id
    }

    fun remove(id: String) = viewModelScope.launch {
        repo.remove(id)
        repo.sync()
        _confirmDelete.value = null
        _openId.value = null
    }
}
