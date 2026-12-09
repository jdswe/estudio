package com.jdswe.estudio.feature.home

import androidx.lifecycle.ViewModel
import com.jdswe.estudio.domain.AuthGateway
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.classes
import com.jdswe.estudio.domain.habits
import com.jdswe.estudio.domain.sessions
import com.jdswe.estudio.domain.settings
import com.jdswe.estudio.domain.tasks
import com.jdswe.estudio.ui.stateOf

/** Today at a glance: the next classes, due tasks, focus time and habits. Read-only. */
class HomeViewModel(store: ItemStore, auth: AuthGateway) : ViewModel() {
    val classes = stateOf(store.classes(), emptyList())
    val tasks = stateOf(store.tasks(), emptyList())
    val habits = stateOf(store.habits(), emptyList())
    val sessions = stateOf(store.sessions(), emptyList())
    val settings = stateOf(store.settings(), Settings())
    val session = stateOf(auth.session, null)
}
