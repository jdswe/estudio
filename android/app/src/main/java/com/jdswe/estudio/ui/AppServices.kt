package com.jdswe.estudio.ui

import androidx.compose.runtime.staticCompositionLocalOf
import com.jdswe.estudio.domain.MusicControls
import com.jdswe.estudio.domain.MusicState
import com.jdswe.estudio.domain.ReminderSwitch
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** What the app layer lends to screens, so features never reach the activity or the services. */
class AppServices(
    val changeLanguage: (tag: String) -> Unit,
    val music: MusicControls,
    val reminders: ReminderSwitch,
)

/** Inert services for previews and UI tests that don't provide any. */
private object NoMusic : MusicControls {
    override val state: StateFlow<MusicState> = MutableStateFlow(MusicState())
    override fun toggle() {}
    override fun next() {}
    override fun toggleRain() {}
}

private object NoReminders : ReminderSwitch {
    override val enabled: StateFlow<Boolean> = MutableStateFlow(false)
    override fun setEnabled(on: Boolean) {}
    override fun canNotify() = false
}

val LocalAppServices = staticCompositionLocalOf { AppServices({}, NoMusic, NoReminders) }
