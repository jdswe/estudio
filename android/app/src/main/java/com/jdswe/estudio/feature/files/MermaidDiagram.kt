package com.jdswe.estudio.feature.files

import android.annotation.SuppressLint
import android.graphics.Color as AndroidColor
import android.view.ViewGroup
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

private const val ORIGIN = "https://appassets.androidplatform.net"
private const val PAGE = "$ORIGIN/assets/mermaid/render.html"

/** What the page answered for the last diagram. */
internal sealed interface MermaidOutcome {
    data class Drawn(val heightDp: Int) : MermaidOutcome
    data class Failed(val message: String) : MermaidOutcome
}

/** The JS call that draws [code]. JSON keeps the user's code a plain string literal, never script. */
internal fun mermaidCall(code: String, dark: Boolean, accent: String): String =
    "window.renderDiagram(${JsonPrimitive(code)}, $dark, ${JsonPrimitive(accent)})"

/** Reads the page's message; null when it is not one of ours. */
internal fun parseMermaidOutcome(message: String): MermaidOutcome? = runCatching {
    val o = Json.parseToJsonElement(message).jsonObject
    o["height"]?.jsonPrimitive?.intOrNull?.let { return MermaidOutcome.Drawn(it.coerceIn(24, 4000)) }
    o["error"]?.jsonPrimitive?.content?.let { MermaidOutcome.Failed(it.take(160)) }
}.getOrNull()

/**
 * Draws a Mermaid diagram with the same engine and version as the web (#134), bundled in the APK.
 * The WebView only runs the local page: no network, no file or content access, no navigation, and
 * Mermaid's strict security level. [onFailed] gets the parser's message so the caller can fall back.
 */
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MermaidDiagram(code: String, onFailed: (String) -> Unit, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    val dark = colors.background.luminance() < 0.5f
    val accent = String.format("#%06X", colors.primary.toArgb() and 0xFFFFFF)
    var height by remember { mutableStateOf<Int?>(null) }
    val call = mermaidCall(code, dark, accent)
    val page = remember { object { var loaded = false; var pending = "" } }

    Box(modifier.fillMaxWidth().height((height ?: 160).dp), contentAlignment = Alignment.Center) {
        AndroidView(
            modifier = Modifier.fillMaxWidth().height((height ?: 160).dp),
            factory = { context ->
                WebView(context).apply {
                    layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
                    setBackgroundColor(AndroidColor.TRANSPARENT)
                    isVerticalScrollBarEnabled = false
                    settings.javaScriptEnabled = true
                    settings.allowFileAccess = false
                    settings.allowContentAccess = false
                    settings.blockNetworkLoads = true
                    val assets = WebViewAssetLoader.Builder()
                        .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
                        .build()
                    webViewClient = object : WebViewClientCompat() {
                        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                            assets.shouldInterceptRequest(request.url)

                        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true

                        // A huge diagram can kill the renderer; show the source instead of crashing the app.
                        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                            onFailed("renderer stopped")
                            return true
                        }

                        override fun onPageFinished(view: WebView, url: String) {
                            page.loaded = true
                            view.evaluateJavascript(page.pending, null)
                        }
                    }
                    if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                        WebViewCompat.addWebMessageListener(this, "estudio", setOf(ORIGIN)) { _, message, _, _, _ ->
                            when (val outcome = message.data?.let(::parseMermaidOutcome)) {
                                is MermaidOutcome.Drawn -> height = outcome.heightDp
                                is MermaidOutcome.Failed -> onFailed(outcome.message)
                                null -> Unit
                            }
                        }
                        loadUrl(PAGE)
                    } else {
                        onFailed("WebView too old")
                    }
                }
            },
            update = { view ->
                if (page.pending != call) {
                    page.pending = call
                    if (page.loaded) view.evaluateJavascript(call, null)
                }
            },
            onRelease = { it.destroy() },
        )
        if (height == null) CircularProgressIndicator(Modifier.align(Alignment.Center))
    }
}
