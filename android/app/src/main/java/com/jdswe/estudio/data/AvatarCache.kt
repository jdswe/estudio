package com.jdswe.estudio.data

import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.toSettings
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.withContext
import java.io.File
import java.security.MessageDigest

/**
 * The account's profile photo (#17). The synced settings say which file and version
 * ("<user id>/<space>.webp#<version>"); this keeps one small copy on the device so the
 * photo shows offline, and downloads it with the user's token when the version changes.
 */
class AvatarCache(private val dir: File, private val repo: Repository, scope: CoroutineScope) {
    private val _image = MutableStateFlow<ImageBitmap?>(null)
    val image: StateFlow<ImageBitmap?> = _image

    init {
        combine(repo.session, repo.observe("setting")) { s, rows ->
            if (s == null) "" else rows.firstOrNull { it.id == SETTINGS_ID }.toSettings().avatar
        }.distinctUntilChanged().onEach { load(it) }.launchIn(scope)
    }

    /** Stores a photo this device just uploaded, so it shows without downloading it again. */
    suspend fun put(ref: String, bytes: ByteArray) = withContext(Dispatchers.IO) {
        write(ref, bytes); _image.value = decode(bytes)
    }

    private suspend fun load(ref: String) = withContext(Dispatchers.IO) {
        if (ref.isBlank()) { clear(); _image.value = null; return@withContext }
        val file = fileFor(ref)
        if (file.exists()) { _image.value = decode(file.readBytes()); return@withContext }
        val bytes = repo.downloadAvatar(ref.substringBefore('#')) ?: return@withContext
        write(ref, bytes); _image.value = decode(bytes)
    }

    private fun write(ref: String, bytes: ByteArray) {
        clear(); fileFor(ref).writeBytes(bytes)
    }

    private fun clear() { dir.listFiles { f -> f.name.startsWith(PREFIX) }?.forEach { it.delete() } }

    private fun fileFor(ref: String): File {
        val hash = MessageDigest.getInstance("SHA-256").digest(ref.toByteArray()).joinToString("") { "%02x".format(it) }.take(24)
        return File(dir, PREFIX + hash)
    }

    private fun decode(bytes: ByteArray): ImageBitmap? = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()

    companion object {
        private const val PREFIX = "avatar-"
    }
}
