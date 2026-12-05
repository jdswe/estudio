package com.jdswe.estudio

import android.app.Application
import android.content.Context
import com.jdswe.estudio.data.BitChatStore
import com.jdswe.estudio.data.FocusController
import com.jdswe.estudio.data.audio.LofiPlayer
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.SyncWorker
import com.jdswe.estudio.data.auth.SessionStore
import com.jdswe.estudio.data.local.AppDatabase
import com.jdswe.estudio.data.remote.SupabaseApi
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

/** Manual dependency container: small app, no DI framework needed. */
class AppContainer(app: Application) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val repository = Repository(AppDatabase.create(app).items(), SupabaseApi(), SessionStore(app))
    val focus = FocusController(app, repository, app.getSharedPreferences("focus", Context.MODE_PRIVATE), scope)
    val lofi = LofiPlayer(app.getSharedPreferences("lofi", Context.MODE_PRIVATE))
    val bitChat = BitChatStore(app.getSharedPreferences("bit", Context.MODE_PRIVATE))
}

class EstudioApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        FocusService.ensureChannel(this)
        LofiService.ensureChannel(this)
        SyncWorker.schedule(this)
    }
}
