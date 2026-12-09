package com.jdswe.estudio.feature.calendar

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.toEvent
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toWeeklyClass
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

/** The calendar screen: weekly classes, one-off events and the visible day range. */
class CalendarViewModel(repo: Repository) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val classes = stateOf(repo.observe("class").map { l -> l.mapNotNull { it.toWeeklyClass() } }, emptyList())
    val events = stateOf(repo.observe("event").map { l -> l.map { it.toEvent() } }, emptyList())
    val settings = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())
}
