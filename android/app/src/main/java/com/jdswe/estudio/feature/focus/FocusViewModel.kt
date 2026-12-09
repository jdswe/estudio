package com.jdswe.estudio.feature.focus

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.data.FocusController
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.FocusMode
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.toSession
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toTask
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

/** The pomodoro screen: the shared timer plus the data it shows. */
class FocusViewModel(repo: Repository, private val focus: FocusController) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val tasks = stateOf(repo.observe("task").map { l -> l.map { it.toTask() }.filter { !it.done } }, emptyList())
    val sessions = stateOf(repo.observe("session").map { l -> l.map { it.toSession() } }, emptyList())
    val settings = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())
    val timer = focus.state

    fun start() = focus.start(settings.value.focus)
    fun pause() = focus.pause()
    fun reset() = focus.reset()
    fun selectMode(mode: FocusMode) = focus.selectMode(mode)
    fun selectTask(id: String) = focus.selectTask(id)
}
