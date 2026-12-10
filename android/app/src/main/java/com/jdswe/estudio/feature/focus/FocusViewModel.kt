package com.jdswe.estudio.feature.focus

import androidx.lifecycle.ViewModel
import com.jdswe.estudio.domain.FocusMode
import com.jdswe.estudio.domain.FocusTimer
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.focusPlan
import com.jdswe.estudio.domain.toSession
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toTask
import com.jdswe.estudio.ui.stateOf
import kotlinx.coroutines.flow.map

/** The pomodoro screen: the shared timer plus the data it shows. */
class FocusViewModel(repo: ItemStore, private val focus: FocusTimer) : ViewModel() {
    val tasks = stateOf(repo.observe("task").map { l -> l.map { it.toTask() }.filter { !it.done } }, emptyList())
    val sessions = stateOf(repo.observe("session").map { l -> l.map { it.toSession() } }, emptyList())
    val settings = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())
    val timer = focus.state

    fun start() = focus.start(settings.value.focusPlan())
    fun pause() = focus.pause()
    fun reset() = focus.reset()
    fun selectMode(mode: FocusMode) = focus.selectMode(mode)
    fun selectTask(id: String) = focus.selectTask(id)
}
