package com.jdswe.estudio.ui.theme

/** The theme preference, stored on the phone and shared with the web settings. */
enum class ThemeChoice {
    System, Light, Dark;

    fun isDark(systemDark: Boolean): Boolean = when (this) {
        System -> systemDark
        Light -> false
        Dark -> true
    }

    companion object {
        fun fromTag(tag: String?): ThemeChoice =
            entries.firstOrNull { it.name.equals(tag, ignoreCase = true) } ?: System
    }
}
