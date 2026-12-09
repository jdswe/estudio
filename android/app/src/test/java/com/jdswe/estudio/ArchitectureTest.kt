package com.jdswe.estudio

import java.io.File
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The Android layer rules from docs/adr/0001 (#156), checked from the source imports.
 *
 *  - app (root package, navigation, platform) may use everything: it wires the app together and
 *    holds the Android glue (services, workers, notifications).
 *  - feature.<x> may use its own package, ui and domain; never another feature.
 *  - ui (shared Compose building blocks) may use ui and domain.
 *  - data may use data and domain.
 *  - domain may use only domain: no Android, no data, no UI.
 */
class ArchitectureTest {
    private val base = "com.jdswe.estudio"
    private val src = File("src/main/java/com/jdswe/estudio")

    private fun layer(pkg: String): String {
        val rest = pkg.removePrefix(base).removePrefix(".")
        val head = rest.substringBefore('.')
        return when {
            rest.isEmpty() || head == "navigation" || head == "platform" -> "app"
            head == "feature" -> "feature." + rest.removePrefix("feature.").substringBefore('.')
            else -> head // domain, data, ui
        }
    }

    private fun allowed(from: String, to: String): Boolean = when {
        from == "app" || from == to -> true
        from.startsWith("feature.") -> to == "ui" || to == "domain"
        from == "ui" -> to == "domain"
        from == "data" -> to == "domain"
        else -> false // domain
    }

    private fun violations(): Set<String> = src.walkTopDown().filter { it.extension == "kt" }.flatMap { file ->
        val text = file.readText()
        val pkg = Regex("""^package ([\w.]+)""", RegexOption.MULTILINE).find(text)!!.groupValues[1]
        val from = layer(pkg)
        val rel = file.relativeTo(src).path
        Regex("""^import ([\w.]+)""", RegexOption.MULTILINE).findAll(text).mapNotNull { m ->
            val imp = m.groupValues[1]
            when {
                from == "domain" && (imp.startsWith("android.") || imp.startsWith("androidx.")) -> "$rel -> $imp"
                !imp.startsWith("$base.") -> null
                imp == "$base.R" || imp == "$base.BuildConfig" -> null
                else -> {
                    val to = layer(imp.substringBeforeLast('.'))
                    if (allowed(from, to)) null else "$rel -> ${imp.substringBeforeLast('.')}"
                }
            }
        }
    }.toSortedSet()

    @Test fun layersOnlyDependInward() {
        val found = violations()
        assertTrue("Forbidden imports (see docs/adr/0001):\n" + found.joinToString("\n"), found.isEmpty())
    }

    @Test fun oneViewModelPerFile() {
        val crowded = src.walkTopDown().filter { it.extension == "kt" }
            .filter { Regex("""^class \w+ViewModel\b""", RegexOption.MULTILINE).findAll(it.readText()).count() > 1 }
            .map { it.name }.toList()
        assertTrue("More than one ViewModel in: $crowded", crowded.isEmpty())
    }
}
