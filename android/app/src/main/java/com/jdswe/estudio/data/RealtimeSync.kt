package com.jdswe.estudio.data

import com.jdswe.estudio.BuildConfig
import com.jdswe.estudio.data.auth.Session
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import java.net.URLEncoder
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

/**
 * Realtime sync (#40). While the app is in the foreground it keeps one Supabase Realtime
 * channel for the signed-in account. A pushed change runs the normal [sync] (pull), so the
 * conflict rule and the per-method space live in one place. Only INSERT and UPDATE are
 * subscribed: they are checked against RLS; DELETE events are not, and the apps never
 * hard-delete. After a drop it reconnects with backoff and pulls to catch up.
 * In the background, WorkManager's periodic sync stays the fallback.
 */
class RealtimeSync(
    private val sessions: Flow<Session?>,
    private val sync: suspend () -> Unit,
    private val scope: CoroutineScope,
    private val baseUrl: String = BuildConfig.SUPABASE_URL,
    private val apiKey: String = BuildConfig.SUPABASE_KEY,
) {
    private val client = OkHttpClient.Builder().pingInterval(20, TimeUnit.SECONDS).build()
    private val foreground = MutableStateFlow(false)
    private var socket: WebSocket? = null
    private var current: Session? = null
    private var heartbeat: Job? = null
    private var reconnect: Job? = null
    private var pending: Job? = null
    private var retries = 0
    private val ref = AtomicInteger()

    init {
        scope.launch {
            sessions.combine(foreground) { s, fg -> if (fg) s else null }
                .distinctUntilChanged { a, b -> a?.userId == b?.userId && a?.space == b?.space && a?.accessToken == b?.accessToken }
                .collect { s -> apply(s) }
        }
    }

    fun resume() { foreground.value = true }
    fun pause() { foreground.value = false }

    @Synchronized
    private fun apply(s: Session?) {
        val sameAccount = s != null && current?.userId == s.userId && current?.space == s.space
        current = s
        when {
            s == null -> close(resetRetries = true)
            sameAccount && socket != null -> send(RealtimeProtocol.tokenMessage(topic(s), s.accessToken, next()))
            else -> { close(resetRetries = false); connect(s) }
        }
    }

    private fun connect(s: Session) {
        val url = baseUrl.replaceFirst("http", "ws") + "/realtime/v1/websocket?apikey=" +
            URLEncoder.encode(apiKey, "UTF-8") + "&vsn=1.0.0"
        socket = client.newWebSocket(Request.Builder().url(url).build(), object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                webSocket.send(RealtimeProtocol.joinMessage(topic(s), s.userId, s.accessToken, next()))
                heartbeat = scope.launch {
                    while (true) { delay(25_000); webSocket.send(RealtimeProtocol.heartbeat(next())) }
                }
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                when (val event = RealtimeProtocol.parse(text, topic(s))) {
                    RealtimeProtocol.Event.Joined -> { if (retries > 0) pull(200); retries = 0 }
                    is RealtimeProtocol.Event.Changed -> if (event.space == null || event.space == s.space) pull(250)
                    RealtimeProtocol.Event.Closed -> webSocket.close(1000, null)
                    RealtimeProtocol.Event.Other -> Unit
                }
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) = dropped(webSocket)
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) = dropped(webSocket)
        })
    }

    @Synchronized
    private fun dropped(webSocket: WebSocket) {
        if (socket !== webSocket) return
        heartbeat?.cancel(); socket = null
        val s = current ?: return
        retries = (retries + 1).coerceAtMost(6)
        reconnect = scope.launch {
            delay(RealtimeProtocol.backoffMillis(retries))
            synchronized(this@RealtimeSync) { if (socket == null && current == s) connect(s) }
        }
    }

    private fun close(resetRetries: Boolean) {
        reconnect?.cancel(); heartbeat?.cancel()
        val old = socket; socket = null
        old?.close(1000, null)
        if (resetRetries) retries = 0
    }

    /** Coalesces a burst of pushed changes into one pull. */
    private fun pull(afterMillis: Long) {
        pending?.cancel()
        pending = scope.launch { delay(afterMillis); runCatching { sync() } }
    }

    private fun send(text: String) { socket?.send(text) }
    private fun next() = ref.incrementAndGet().toString()
    private fun topic(s: Session) = "realtime:items-${s.userId}-${s.space}"
}

/** The Phoenix channel messages Supabase Realtime speaks, kept pure for unit tests. */
internal object RealtimeProtocol {
    private val json = Json { ignoreUnknownKeys = true }

    sealed interface Event {
        data object Joined : Event
        data class Changed(val space: String?) : Event
        data object Closed : Event
        data object Other : Event
    }

    fun joinMessage(topic: String, userId: String, token: String, ref: String): String = message(topic, "phx_join", ref, buildJsonObject {
        put("config", buildJsonObject {
            put("broadcast", buildJsonObject { put("self", false) })
            put("presence", buildJsonObject { put("key", "") })
            put("postgres_changes", buildJsonArray {
                for (event in listOf("INSERT", "UPDATE")) add(buildJsonObject {
                    put("event", event); put("schema", "public"); put("table", "items"); put("filter", "user_id=eq.$userId")
                })
            })
            put("private", false)
        })
        put("access_token", token)
    })

    fun tokenMessage(topic: String, token: String, ref: String) =
        message(topic, "access_token", ref, buildJsonObject { put("access_token", token) })

    fun heartbeat(ref: String) = message("phoenix", "heartbeat", ref, buildJsonObject { })

    fun parse(text: String, topic: String): Event {
        val m = runCatching { json.parseToJsonElement(text).jsonObject }.getOrNull() ?: return Event.Other
        val event = m["event"]?.jsonPrimitive?.contentOrNull
        val payload = m["payload"] as? JsonObject
        return when {
            event == "phx_reply" && m["topic"]?.jsonPrimitive?.contentOrNull == topic &&
                payload?.get("status")?.jsonPrimitive?.contentOrNull == "ok" -> Event.Joined
            event == "postgres_changes" -> {
                val record = (payload?.get("data") as? JsonObject)?.get("record") as? JsonObject
                Event.Changed(record?.get("space")?.jsonPrimitive?.contentOrNull)
            }
            event == "phx_error" || event == "phx_close" -> Event.Closed
            else -> Event.Other
        }
    }

    fun backoffMillis(retries: Int): Long = minOf(30_000L, 1_000L shl (retries - 1).coerceIn(0, 5))

    private fun message(topic: String, event: String, ref: String, payload: JsonObject) = buildJsonObject {
        put("topic", topic); put("event", event); put("payload", payload); put("ref", ref)
    }.toString()
}
