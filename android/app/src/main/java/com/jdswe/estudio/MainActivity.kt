package com.jdswe.estudio

import android.content.Context
import android.content.res.Configuration
import java.util.Locale
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import com.jdswe.estudio.ui.EstudioRoot
import com.jdswe.estudio.ui.theme.EstudioTheme
import com.jdswe.estudio.ui.theme.ThemeChoice

class MainActivity : ComponentActivity() {
    private var themeChoice by mutableStateOf(ThemeChoice.System)

    override fun attachBaseContext(newBase: Context) {
        val lang = newBase.getSharedPreferences("appearance", MODE_PRIVATE).getString("language", null)
        val base = if (lang == null) newBase else {
            val config = Configuration(newBase.resources.configuration)
            config.setLocale(Locale.forLanguageTag(lang))
            newBase.createConfigurationContext(config)
        }
        super.attachBaseContext(base)
    }

    fun changeLanguage(tag: String) {
        getSharedPreferences("appearance", MODE_PRIVATE).edit { putString("language", tag) }
        recreate()
    }

    private fun changeTheme(choice: ThemeChoice) {
        themeChoice = choice
        getSharedPreferences("appearance", MODE_PRIVATE).edit { putString("theme", choice.name) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        themeChoice = ThemeChoice.fromTag(getSharedPreferences("appearance", MODE_PRIVATE).getString("theme", null))
        val container = (application as EstudioApp).container
        val repo = container.repository
        setContent {
            EstudioTheme(dark = themeChoice.isDark(isSystemInDarkTheme())) {
                EstudioRoot(repo, container.focus, themeChoice, ::changeTheme, container::signOut)
            }
        }
    }
}
