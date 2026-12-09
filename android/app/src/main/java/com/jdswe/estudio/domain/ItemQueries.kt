package com.jdswe.estudio.domain

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

/* The typed lists most screens read, built from the raw items in an [ItemStore]. */

fun ItemStore.tasks(): Flow<List<Task>> = observe("task").map { l -> l.map { it.toTask() } }

fun ItemStore.classes(): Flow<List<WeeklyClass>> = observe("class").map { rows -> rows.mapNotNull { it.toWeeklyClass() } }

fun ItemStore.habits(): Flow<List<Habit>> = observe("habit").map { l -> l.map { it.toHabit() }.sortedBy { it.order } }

fun ItemStore.sessions(): Flow<List<FocusSession>> = observe("session").map { l -> l.map { it.toSession() } }

fun ItemStore.settings(): Flow<Settings> = observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }
