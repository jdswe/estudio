package com.jdswe.estudio.feature.tasks

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.SyncState
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.tasks
import com.jdswe.estudio.ui.stateOf
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.time.Instant
import java.time.LocalDate

/** The task list and its edits. Each edit is saved here and then synced. */
class TasksViewModel(private val store: ItemStore) : ViewModel() {
    val tasks: StateFlow<List<Task>> = stateOf(store.tasks(), emptyList())
    val syncState: StateFlow<SyncState> = store.syncState

    fun sync() = viewModelScope.launch { store.sync() }

    fun saveTask(id: String?, title: String, subject: String, due: LocalDate?, prio: Int, notes: String) = viewModelScope.launch {
        val base = id?.let { store.get(it)?.data } ?: buildJsonObject {
            put("time", ""); put("done", false); put("project", ""); put("status", "todo")
        }
        val data = JsonObject(
            base + mapOf(
                "title" to JsonPrimitive(title.trim()),
                "subject" to JsonPrimitive(subject.trim()),
                "due" to JsonPrimitive(due?.toString() ?: ""),
                "prio" to JsonPrimitive(prio),
                "notes" to JsonPrimitive(notes.trim()),
            ),
        )
        store.put("task", data, id); store.sync()
    }

    fun toggleTask(t: Task) = viewModelScope.launch {
        val done = !t.done
        store.patch(t.id, mapOf(
            "done" to JsonPrimitive(done),
            "status" to JsonPrimitive(if (done) "done" else "todo"),
            "doneAt" to JsonPrimitive(if (done) Instant.now().toString() else ""),
        ))
        store.sync()
    }

    fun deleteTask(id: String) = viewModelScope.launch { store.remove(id); store.sync() }
}
