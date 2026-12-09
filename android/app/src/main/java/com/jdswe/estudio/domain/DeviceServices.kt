package com.jdswe.estudio.domain

import kotlinx.coroutines.flow.StateFlow

/* Things the phone does for a screen that only the app layer may touch (services, alarms, the activity). */

/** The study music as the focus screen shows it. */
data class MusicState(val playing: Boolean = false, val trackName: String = "", val rain: Boolean = false)

/** Controls for the study music; it keeps playing in a foreground service. */
interface MusicControls {
    val state: StateFlow<MusicState>
    /** Plays or pauses. */
    fun toggle()
    fun next()
    fun toggleRain()
}

/** Reminders while Estudio is closed (#41). */
interface ReminderSwitch {
    val enabled: StateFlow<Boolean>
    fun setEnabled(on: Boolean)
    /** False when Android still has to grant the notification permission. */
    fun canNotify(): Boolean
}
