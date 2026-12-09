package com.jdswe.estudio.feature.calendar

import androidx.lifecycle.ViewModel
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.toEvent
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.ui.stateOf
import kotlinx.coroutines.flow.map

/** The calendar screen: weekly classes, one-off events and the visible day range. */
class CalendarViewModel(repo: ItemStore) : ViewModel() {
    val classes = stateOf(repo.observe("class").map { l -> l.mapNotNull { it.toWeeklyClass() } }, emptyList())
    val events = stateOf(repo.observe("event").map { l -> l.map { it.toEvent() } }, emptyList())
    val settings = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())
}
