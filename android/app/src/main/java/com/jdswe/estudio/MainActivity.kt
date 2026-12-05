package com.jdswe.estudio

import android.content.Context
import android.content.res.Configuration
import java.util.Locale
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.content.edit
import com.jdswe.estudio.ui.EstudioRoot
import com.jdswe.estudio.ui.theme.EstudioTheme

class MainActivity : ComponentActivity() {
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

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val repo = (application as EstudioApp).container.repository
        setContent { EstudioTheme { EstudioRoot(repo) } }
    }
}
