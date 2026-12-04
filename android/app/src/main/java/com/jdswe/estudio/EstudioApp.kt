package com.jdswe.estudio

import android.app.Application
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.SyncWorker
import com.jdswe.estudio.data.auth.SessionStore
import com.jdswe.estudio.data.local.AppDatabase
import com.jdswe.estudio.data.remote.SupabaseApi

/** Manual dependency container: small app, no DI framework needed. */
class AppContainer(app: Application) {
    val repository = Repository(AppDatabase.create(app).items(), SupabaseApi(), SessionStore(app))
}

class EstudioApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        SyncWorker.schedule(this)
    }
}
