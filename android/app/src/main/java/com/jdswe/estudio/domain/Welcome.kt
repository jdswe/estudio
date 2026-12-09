package com.jdswe.estudio.domain

/** Whether Bit greets someone for the first time on this device or welcomes them back (#86). */
enum class Greeting { First, Back }

/**
 * Decides the greeting for [owner] (user id + sign-in space) given the owners already greeted on
 * this device, and returns the updated list. Only the last [keep] owners are remembered.
 */
fun greet(seen: List<String>, owner: String, keep: Int = 20): Pair<Greeting, List<String>> =
    if (owner in seen) Greeting.Back to seen
    else Greeting.First to (seen + owner).takeLast(keep)

/** The first word of a display name, or null when there is none to show. */
fun firstName(name: String): String? = name.trim().substringBefore(" ").ifBlank { null }
