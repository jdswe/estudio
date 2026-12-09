package com.jdswe.estudio.feature.habits

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.domain.Habit
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.habits
import com.jdswe.estudio.ui.stateOf
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put
import java.time.LocalDate

/** Habits, their daily check-ins and their edits. */
class HabitsViewModel(private val store: ItemStore) : ViewModel() {
    val habits: StateFlow<List<Habit>> = stateOf(store.habits(), emptyList())

    fun toggleHabitDay(h: Habit, day: LocalDate) = viewModelScope.launch {
        val item = store.get(h.id) ?: return@launch
        val log = runCatching { item.data["log"]?.jsonObject }.getOrNull() ?: JsonObject(emptyMap())
        val key = day.toString()
        val next = if (day in h.log) log - key else log + (key to JsonPrimitive(true))
        store.patch(h.id, mapOf("log" to JsonObject(next))); store.sync()
    }

    fun saveHabit(id: String?, name: String, icon: String) = viewModelScope.launch {
        val base = id?.let { store.get(it)?.data } ?: buildJsonObject { put("log", JsonObject(emptyMap())); put("order", habits.value.size) }
        store.put("habit", JsonObject(base + mapOf("name" to JsonPrimitive(name.trim()), "icon" to JsonPrimitive(icon))), id); store.sync()
    }

    fun deleteHabit(id: String) = viewModelScope.launch { store.remove(id); store.sync() }
}
