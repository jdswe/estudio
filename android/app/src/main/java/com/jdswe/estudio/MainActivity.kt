package com.jdswe.estudio

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.jdswe.estudio.ui.EstudioRoot
import com.jdswe.estudio.ui.theme.EstudioTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val repo = (application as EstudioApp).container.repository
        setContent { EstudioTheme { EstudioRoot(repo) } }
    }
}
