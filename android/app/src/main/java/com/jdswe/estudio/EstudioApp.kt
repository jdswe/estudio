package com.jdswe.estudio

import android.app.Application
import android.content.Context
import android.content.Intent
import com.jdswe.estudio.data.BitChatStore
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.audio.LofiPlayer
import com.jdswe.estudio.data.auth.SessionStore
import com.jdswe.estudio.data.local.AppDatabase
import com.jdswe.estudio.data.remote.SupabaseApi
import com.jdswe.estudio.platform.FocusController
import com.jdswe.estudio.platform.FocusService
import com.jdswe.estudio.platform.LofiControls
import com.jdswe.estudio.platform.LofiService
import com.jdswe.estudio.platform.NotificationStyleColors
import com.jdswe.estudio.platform.ReminderScheduler
import com.jdswe.estudio.platform.SyncWorker
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

/** Manual dependency container: small app, no DI framework needed. */
class AppContainer(app: Application) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val repository = Repository(AppDatabase.create(app).items(), SupabaseApi(), SessionStore(app))
    val focus = FocusController(app, repository, app.getSharedPreferences("focus", Context.MODE_PRIVATE), scope)
    val lofi = LofiPlayer(app.getSharedPreferences("lofi", Context.MODE_PRIVATE))
    /** Profile photo kept on the device (#17). */
    val avatars = com.jdswe.estudio.data.AvatarCache(app.filesDir, repository, scope)
    /** Class and deadline reminders scheduled on the device (#41). */
    val reminders = ReminderScheduler(app, repository, app.getSharedPreferences("reminders", Context.MODE_PRIVATE), scope)
    /** The study music as screens control it. */
    val music = LofiControls(app, lofi, scope)
    val bitChat = BitChatStore(app.getSharedPreferences("bit", Context.MODE_PRIVATE))
    /** Live updates while the app is visible (#40); MainActivity resumes and pauses it. */
    val realtime = com.jdswe.estudio.data.RealtimeSync(repository.session, { repository.sync() }, scope)
    private val signOutCoordinator = SignOutCoordinator(repository::signOut) {
        focus.reset()
        lofi.pause()
        app.stopService(Intent(app, LofiService::class.java))
    }

    suspend fun signOut(): Boolean = signOutCoordinator.signOut()

    /** Same background cleanup as sign-out, plus the Bit chat kept on this phone. */
    suspend fun deleteAccount(): Boolean =
        SignOutCoordinator(repository::deleteAccount) {
            focus.reset()
            lofi.pause()
            bitChat.clear()
        }.signOut()
}

internal class SignOutCoordinator(
    private val performSignOut: suspend () -> Boolean,
    private val stopBackgroundWork: () -> Unit,
) {
    suspend fun signOut(): Boolean {
        if (!performSignOut()) return false
        stopBackgroundWork()
        return true
    }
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
