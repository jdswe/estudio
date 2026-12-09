package com.jdswe.estudio

import android.content.Context
import android.content.Intent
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
import androidx.lifecycle.lifecycleScope
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.ui.EstudioRoot
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive
import com.jdswe.estudio.ui.OAuthCallback
import com.jdswe.estudio.ui.theme.EstudioTheme
import com.jdswe.estudio.ui.theme.ThemeChoice

class MainActivity : ComponentActivity() {
    private var themeChoice by mutableStateOf(ThemeChoice.System)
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
        // The look follows the account to the other devices (#36); the web reads "system" / "light" / "dark".
        val repo = (application as EstudioApp).container.repository
        lifecycleScope.launch {
            val current = repo.get(SETTINGS_ID)?.data ?: JsonObject(emptyMap())
            repo.put("setting", JsonObject(current + ("theme" to JsonPrimitive(choice.name.lowercase()))), SETTINGS_ID)
            repo.sync()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        themeChoice = ThemeChoice.fromTag(getSharedPreferences("appearance", MODE_PRIVATE).getString("theme", null))
        oauth = parseOAuth(intent)
        val container = (application as EstudioApp).container
        val repo = container.repository
        lifecycleScope.launch {
            repo.observe("setting").collect { items ->
                val tag = items.firstOrNull { it.id == SETTINGS_ID }?.data?.get("theme")?.jsonPrimitive?.contentOrNull ?: return@collect
                val choice = ThemeChoice.fromTag(tag)
                if (choice != themeChoice) {
                    themeChoice = choice
                    getSharedPreferences("appearance", MODE_PRIVATE).edit { putString("theme", choice.name) }
                }
            }
        }
        setContent {
            EstudioTheme(dark = themeChoice.isDark(isSystemInDarkTheme())) {
                EstudioRoot(repo, container.focus, themeChoice, ::changeTheme, container::signOut, container::deleteAccount, oauth) { oauth = null }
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
