package com.jdswe.estudio.feature.files

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Draw
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material.icons.outlined.Schema
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.remember
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.Folder
import com.jdswe.estudio.domain.Note
import com.jdswe.estudio.domain.MdBlock
import com.jdswe.estudio.domain.parseMarkdown
import com.jdswe.estudio.domain.folderPath
import com.jdswe.estudio.domain.parseNotebookPages
import com.jdswe.estudio.domain.withoutDuplicateTitleHeading

@Composable
fun FilesScreen(vm: FilesViewModel, onBack: () -> Unit) {
    val folders by vm.folders.collectAsState()
    val docs by vm.docs.collectAsState()
    val openId by vm.openId.collectAsState()
    var folder by rememberSaveable { mutableStateOf("") }
    val open = docs.firstOrNull { it.id == openId }
    if (open != null) NoteScreen(open, onBack = { vm.close() }, onSave = { t, b, kind -> vm.save(open.id, t, b, kind) })
    else FolderScreen(folders, docs, folder, { folder = it }, onOpen = { vm.open(it) }, onCreate = { vm.create(folder) }, onBack = onBack)
}

@Composable
private fun FolderScreen(
    folders: List<Folder>,
    docs: List<Note>,
    folder: String,
    onFolder: (String) -> Unit,
    onOpen: (String) -> Unit,
    onCreate: () -> Unit,
    onBack: () -> Unit,
) {
    val path = folderPath(folder, folders)
    val subFolders = folders.filter { it.parent == folder }
    val files = docs.filter { it.folder == folder }
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, stringResource(R.string.back)) }
            Text(stringResource(R.string.files_title), fontSize = 24.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.weight(1f))
            IconButton(onCreate) { Icon(Icons.Outlined.Add, stringResource(R.string.files_new)) }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
            TextButton({ onFolder("") }) { Text(stringResource(R.string.root_folder)) }
            path.forEach { f ->
                Text("·", color = MaterialTheme.colorScheme.onSurfaceVariant)
                TextButton({ onFolder(f.id) }) { Text(f.name, maxLines = 1) }
            }
        }
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            subFolders.forEach { f ->
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surface)
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                        .clickable { onFolder(f.id) }.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Outlined.Folder, null, tint = MaterialTheme.colorScheme.primary)
                    Spacer(Modifier.width(12.dp))
                    Text(f.name, Modifier.weight(1f), fontSize = 16.sp)
                    Text("${docs.count { it.folder == f.id }}", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
                }
            }
            files.forEach { n ->
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surface)
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                        .clickable { onOpen(n.id) }.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(iconFor(n.kind), null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.width(12.dp))
                    Text(n.title.ifBlank { stringResource(R.string.untitled) }, Modifier.weight(1f), fontSize = 15.sp, maxLines = 1)
                }
            }
            if (subFolders.isEmpty() && files.isEmpty()) {
                Text(stringResource(R.string.files_empty), color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

private fun iconFor(kind: String): ImageVector = when (kind) {
    "board" -> Icons.Outlined.Draw
    "diagram" -> Icons.Outlined.Schema
    "notebook" -> Icons.Outlined.Edit
    else -> Icons.Outlined.Description
}

@Composable
private fun NoteScreen(note: Note, onBack: () -> Unit, onSave: (String, String, String) -> Unit) {
    var editing by rememberSaveable(note.id) { mutableStateOf(note.kind == "note" && note.title.isBlank()) }
    var title by rememberSaveable(note.id) { mutableStateOf(note.title) }
    var body by rememberSaveable(note.id) { mutableStateOf(withoutDuplicateTitleHeading(note.body, note.title)) }
    var invalidNotebook by rememberSaveable(note.id) { mutableStateOf(false) }
    val canEdit = note.kind == "note" || note.kind == "diagram" || note.kind == "notebook"
    Column(Modifier.fillMaxSize().imePadding()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, stringResource(R.string.back)) }
            Text(stringResource(R.string.files_doc), fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.weight(1f))
            if (canEdit) {
                TextButton(onClick = { editing = true; invalidNotebook = false }) {
                    Text(stringResource(R.string.edit), color = if (editing) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
                }
                TextButton(onClick = { editing = false; invalidNotebook = false }) {
                    Text(stringResource(R.string.preview), color = if (editing) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.primary)
                }
                if (editing) IconButton({
                    if (note.kind == "notebook" && parseNotebookPages(body) == null) {
                        invalidNotebook = true
                    } else {
                        onSave(title, withoutDuplicateTitleHeading(body, title), note.kind)
                        invalidNotebook = false
                        editing = false
                    }
                }) {
                    Icon(Icons.Outlined.Save, stringResource(R.string.save))
                }
            }
        }
        if (editing) {
            OutlinedTextField(
                title, { title = it }, Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                placeholder = { Text(stringResource(R.string.untitled)) }, singleLine = true,
            )
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(
                body, { body = it }, Modifier.fillMaxWidth().weight(1f).padding(horizontal = 16.dp),
                placeholder = {
                    Text(stringResource(if (note.kind == "note") R.string.files_body_hint else R.string.files_source_hint))
                },
            )
            if (invalidNotebook) {
                Text(
                    stringResource(R.string.files_notebook_invalid),
                    Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                    color = MaterialTheme.colorScheme.error,
                )
            }
        } else {
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp)) {
                Text(title.ifBlank { stringResource(R.string.untitled) }, fontSize = 26.sp, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(12.dp))
                when {
                    note.kind == "board" && note.scene.isNotBlank() -> BoardView(note.scene, Modifier.fillMaxWidth().height(420.dp))
                    note.kind == "board" -> Text(stringResource(R.string.files_board_web), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    note.kind == "diagram" -> DiagramPreview(body)
                    note.kind == "notebook" -> NotebookPreview(body, note.paper)
                    else -> Markdown(withoutDuplicateTitleHeading(body, note.title))
                }
            }
        }
    }
}

/** Small Markdown renderer: headings, lists, to-dos, quotes, code and plain lines. */
private val INLINE_MD = Regex("""\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_|`([^`]+)`|~~([^~]+)~~|\[([^\]]+)]\(([^)]+)\)""")

/** Bold, italic, code, strike and links as an AnnotatedString (the web renderer equivalent). */
@Composable
private fun inlineMd(text: String): AnnotatedString {
    val colors = MaterialTheme.colorScheme
    return remember(text, colors.primary, colors.surfaceVariant) {
        buildAnnotatedString {
            var last = 0
            INLINE_MD.findAll(text).forEach { m ->
                append(text.substring(last, m.range.first))
                val g = m.groups
                when {
                    g[1] != null -> withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append(g[1]!!.value) }
                    g[2] != null -> withStyle(SpanStyle(fontStyle = FontStyle.Italic)) { append(g[2]!!.value) }
                    g[3] != null -> withStyle(SpanStyle(fontStyle = FontStyle.Italic)) { append(g[3]!!.value) }
                    g[4] != null -> withStyle(SpanStyle(fontFamily = FontFamily.Monospace, background = colors.surfaceVariant)) { append(g[4]!!.value) }
                    g[5] != null -> withStyle(SpanStyle(textDecoration = TextDecoration.LineThrough)) { append(g[5]!!.value) }
                    g[6] != null -> withStyle(SpanStyle(color = colors.primary, textDecoration = TextDecoration.Underline)) { append(g[6]!!.value) }
                }
                last = m.range.last + 1
            }
            append(text.substring(last))
        }
    }
}

/** Markdown preview for notes: headings, lists, todos, quotes, code, tables and inline styles. */
@Composable
private fun Markdown(text: String) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        parseMarkdown(text).forEach { block ->
            when (block) {
                is MdBlock.Heading -> Text(
                    inlineMd(block.text),
                    fontSize = when (block.level) { 1 -> 22.sp; 2 -> 19.sp; 3 -> 16.sp; else -> 15.sp },
                    fontWeight = FontWeight.SemiBold,
                )
                is MdBlock.Paragraph -> Text(inlineMd(block.text), fontSize = 15.sp, lineHeight = 21.sp)
                is MdBlock.Bullet -> Row {
                    Text(block.marker + " ", fontSize = 15.sp, color = MaterialTheme.colorScheme.primary)
                    Text(inlineMd(block.text), fontSize = 15.sp, lineHeight = 21.sp)
                }
                is MdBlock.Todo -> TodoRow(block.text, block.done)
                is MdBlock.Quote -> Row {
                    Box(Modifier.width(3.dp).height(18.dp).background(MaterialTheme.colorScheme.primary))
                    Spacer(Modifier.width(8.dp))
                    Text(inlineMd(block.text), color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 14.sp)
                }
                // Mermaid blocks are drawn like the web does (#134); a bad one falls back to its code.
                is MdBlock.Code -> if (block.lang == "mermaid") DiagramPreview(block.text) else Text(
                    block.text, fontFamily = FontFamily.Monospace, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).background(MaterialTheme.colorScheme.surfaceVariant).padding(10.dp),
                )
                MdBlock.Rule -> HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                is MdBlock.Table -> MdTable(block)
            }
        }
    }
}

@Composable
private fun MdTable(table: MdBlock.Table) {
    val colors = MaterialTheme.colorScheme
    val cols = maxOf(table.header.size, table.rows.maxOfOrNull { it.size } ?: 0)
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).border(1.dp, colors.outlineVariant, RoundedCornerShape(10.dp))) {
        Row(Modifier.fillMaxWidth().background(colors.surfaceVariant).padding(horizontal = 8.dp, vertical = 7.dp)) {
            for (c in 0 until cols) Text(inlineMd(table.header.getOrElse(c) { "" }), Modifier.weight(1f), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
        }
        table.rows.forEach { row ->
            HorizontalDivider(color = colors.outlineVariant)
            Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp)) {
                for (c in 0 until cols) Text(inlineMd(row.getOrElse(c) { "" }), Modifier.weight(1f), fontSize = 12.sp)
            }
        }
    }
}

@Composable
private fun TodoRow(text: String, done: Boolean) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(
            Icons.Outlined.CheckCircle, null, Modifier.size(16.dp),
            tint = if (done) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
        )
        Spacer(Modifier.width(8.dp))
        Text(inlineMd(text), fontSize = 15.sp, color = if (done) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface)
    }
}
