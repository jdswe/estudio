package com.jdswe.estudio.feature.bit

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.outlined.DeleteSweep
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.ChatMessage
import com.jdswe.estudio.ui.Avatar
import com.jdswe.estudio.ui.Bit
import com.jdswe.estudio.ui.BitMood
import com.jdswe.estudio.ui.LocalAvatar

@Composable
fun BitChatScreen(vm: BitViewModel, onBack: () -> Unit) {
    val messages by vm.messages.collectAsState()
    val busy by vm.busy.collectAsState()
    val error by vm.error.collectAsState()
    var text by rememberSaveable { mutableStateOf("") }
    val list = rememberLazyListState()
    LaunchedEffect(messages.size, busy) { if (messages.isNotEmpty()) list.animateScrollToItem(messages.size) }

    Column(Modifier.fillMaxSize().imePadding()) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, stringResource(R.string.back)) }
            Text("Bit", fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.weight(1f))
            IconButton({ vm.clear() }) { Icon(Icons.Outlined.DeleteSweep, stringResource(R.string.bit_new)) }
        }
        LazyColumn(
            Modifier.weight(1f).fillMaxWidth(), state = list,
            contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            if (messages.isEmpty()) item { EmptyChat() }
            items(messages) { m -> Bubble(m) }
            if (busy) item {
                Row(Modifier.padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                }
            }
        }
        error?.let {
            Text(
                stringResource(it), Modifier.padding(horizontal = 16.dp),
                color = MaterialTheme.colorScheme.error, fontSize = 13.sp,
            )
        }
        Row(
            Modifier.fillMaxWidth().padding(12.dp),
            verticalAlignment = Alignment.Bottom,
        ) {
            OutlinedTextField(
                text, { text = it }, Modifier.weight(1f),
                placeholder = { Text(stringResource(R.string.bit_hint)) },
                maxLines = 4, shape = RoundedCornerShape(14.dp),
            )
            Spacer(Modifier.width(8.dp))
            IconButton(
                { val t = text; text = ""; vm.send(t) },
                enabled = text.isNotBlank() && !busy,
                modifier = Modifier.background(MaterialTheme.colorScheme.primary, CircleShape).size(48.dp),
            ) {
                Icon(
                    Icons.AutoMirrored.Outlined.Send, stringResource(R.string.bit_send),
                    tint = MaterialTheme.colorScheme.onPrimary,
                )
            }
        }
    }
}

@Composable
private fun EmptyChat() {
    Column(
        Modifier.fillMaxWidth().padding(vertical = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Bit(BitMood.Happy, Modifier.size(96.dp))
        Text(stringResource(R.string.bit_hello), Modifier.padding(horizontal = 24.dp), fontSize = 15.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(stringResource(R.string.bit_intro_short), Modifier.padding(horizontal = 24.dp), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun Bubble(m: ChatMessage) {
    val mine = m.role == "user"
    androidx.compose.foundation.layout.Row(
        Modifier.fillMaxWidth(),
        horizontalArrangement = if (mine) Arrangement.End else Arrangement.Start,
        verticalAlignment = Alignment.Bottom,
    ) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = when {
                mine -> MaterialTheme.colorScheme.primaryContainer
                m.local -> MaterialTheme.colorScheme.surfaceVariant
                else -> MaterialTheme.colorScheme.surface
            },
            modifier = Modifier.widthIn(max = 320.dp),
        ) {
            Text(
                m.res?.let { stringResource(it) } ?: m.text,
                Modifier.padding(horizontal = 12.dp, vertical = 8.dp), fontSize = 15.sp,
            )
        }
        if (mine && LocalAvatar.current != null) {
            androidx.compose.foundation.layout.Spacer(Modifier.width(6.dp))
            Avatar("", 24.dp)
        }
    }
}
