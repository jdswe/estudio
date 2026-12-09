package com.jdswe.estudio

import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import androidx.lifecycle.lifecycleScope
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.navigation.EstudioRoot
import com.jdswe.estudio.navigation.OAuthCallback
import com.jdswe.estudio.ui.AppServices
import com.jdswe.estudio.ui.LocalAppServices
import com.jdswe.estudio.ui.theme.Accent
import com.jdswe.estudio.ui.theme.Appearance
import com.jdswe.estudio.ui.theme.Backdrop
import com.jdswe.estudio.ui.theme.EstudioTheme
import com.jdswe.estudio.ui.theme.LocalAppearance
import com.jdswe.estudio.ui.theme.ThemeChoice
import com.jdswe.estudio.ui.theme.readLook
import com.jdswe.estudio.ui.theme.withLook
import java.util.Locale
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject

class MainActivity : ComponentActivity() {
    private var themeChoice by mutableStateOf(ThemeChoice.System)
    private var accent by mutableStateOf(Accent.Violet)
    private var backdrop by mutableStateOf(Backdrop.Dots)
    private var oauth by mutableStateOf<OAuthCallback?>(null)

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
        // The web reads "system" / "light" / "dark".
        saveLook("theme", choice.name.lowercase())
    }

    // Accent and background (#85), with the same keys and values as the web.
    private fun changeAccent(choice: Accent) {
        accent = choice
        getSharedPreferences("appearance", MODE_PRIVATE).edit { putString("accent", choice.key) }
        saveLook("accent", choice.key)
    }

    private fun changeBackdrop(choice: Backdrop) {
        backdrop = choice
        getSharedPreferences("appearance", MODE_PRIVATE).edit { putString("bg", choice.key) }
        saveLook("bg", choice.key)
    }

    /** The look follows the account to the other devices through the synced settings (#36). */
    private fun saveLook(key: String, value: String) {
        val repo = (application as EstudioApp).container.repository
        lifecycleScope.launch {
            val current = repo.get(SETTINGS_ID)?.data ?: JsonObject(emptyMap())
            repo.put("setting", withLook(current, key, value), SETTINGS_ID)
            repo.sync()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val prefs = getSharedPreferences("appearance", MODE_PRIVATE)
        themeChoice = ThemeChoice.fromTag(prefs.getString("theme", null))
        accent = Accent.fromKey(prefs.getString("accent", null))
        backdrop = Backdrop.fromKey(prefs.getString("bg", null))
        oauth = parseOAuth(intent)
        val container = (application as EstudioApp).container
        val repo = container.repository
        lifecycleScope.launch {
            repo.observe("setting").collect { items ->
                val look = readLook(items.firstOrNull { it.id == SETTINGS_ID }?.data ?: return@collect)
                look.theme?.let { ThemeChoice.fromTag(it) }?.takeIf { it != themeChoice }?.let {
                    themeChoice = it; prefs.edit { putString("theme", it.name) }
                }
                look.accent?.takeIf { it != accent }?.let { accent = it; prefs.edit { putString("accent", it.key) } }
                look.backdrop?.takeIf { it != backdrop }?.let { backdrop = it; prefs.edit { putString("bg", it.key) } }
            }
        }
        setContent {
            EstudioTheme(dark = themeChoice.isDark(isSystemInDarkTheme()), accent = accent) {
                CompositionLocalProvider(
                    LocalAppearance provides Appearance(accent, backdrop, ::changeAccent, ::changeBackdrop),
                    LocalAppServices provides AppServices(::changeLanguage, container.music, container.reminders),
                ) {
                    EstudioRoot(repo, container.focus, themeChoice, ::changeTheme, container::signOut, container::deleteAccount, oauth) { oauth = null }
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        (application as EstudioApp).container.realtime.resume()
    }

    override fun onStop() {
        (application as EstudioApp).container.realtime.pause()
        super.onStop()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        oauth = parseOAuth(intent)
    }

    /** The OAuth callback is a deep link; the code is consumed once and never kept in the Intent. */
    private fun parseOAuth(intent: Intent?): OAuthCallback? {
        val data = intent?.data ?: return null
        if (data.scheme != "estudio" || data.host != "login-callback") return null
        intent.data = null
        return OAuthCallback(
            code = data.getQueryParameter("code"),
            error = data.getQueryParameter("error_description") ?: data.getQueryParameter("error"),
        )
    }
}
