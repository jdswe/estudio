package com.jdswe.estudio.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.scale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** The signed-in account's photo, or null to show the initial (#17). */
val LocalAvatar = staticCompositionLocalOf<ImageBitmap?> { null }

@Composable
fun Avatar(letter: String, size: Dp, modifier: Modifier = Modifier, background: Color = MaterialTheme.colorScheme.primary, content: Color = MaterialTheme.colorScheme.onPrimary) {
    val photo = LocalAvatar.current
    Box(modifier.size(size).clip(CircleShape).background(background), contentAlignment = Alignment.Center) {
        if (photo != null) Image(photo, contentDescription = null, Modifier.size(size), contentScale = ContentScale.Crop)
        else Text(letter.take(1).uppercase(), color = content, fontSize = (size.value * 0.4f).sp, fontWeight = FontWeight.Bold)
    }
}

/** Reads a picked image and turns it into the 256 px WebP that gets uploaded; null if it is not an image. */
suspend fun shrinkPhoto(context: Context, uri: Uri): ByteArray? = withContext(Dispatchers.IO) {
    runCatching {
        val bitmap = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { d, info, _ ->
                val longest = maxOf(info.size.width, info.size.height)
                if (longest > 1024) d.setTargetSampleSize(longest / 1024)
                d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            }
        } else {
            val opts = BitmapFactory.Options().apply { inSampleSize = 4 }
            context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
        } ?: return@runCatching null
        encodeAvatar(bitmap)
    }.getOrNull()
}


private const val AVATAR_SIZE = 256

/** Square-crops [source] to 256 px and encodes it as WebP, the format the profile photo is stored in. */
internal fun encodeAvatar(source: Bitmap): ByteArray {
    val n = minOf(source.width, source.height)
    val square = Bitmap.createBitmap(source, (source.width - n) / 2, (source.height - n) / 2, n, n)
    val scaled = square.scale(AVATAR_SIZE, AVATAR_SIZE)
    val out = java.io.ByteArrayOutputStream()
    @Suppress("DEPRECATION")
    val format = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP
    scaled.compress(format, 85, out)
    return out.toByteArray()
}
