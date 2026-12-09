package com.jdswe.estudio.domain

import com.jdswe.estudio.domain.Item
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.junit.Assert.assertEquals
import org.junit.Test

class SettingsTest {
    @Test
    fun profileBackgroundDefaultsForExistingSettings() {
        val item = Item(SETTINGS_ID, "setting", buildJsonObject { put("name", "Ada") }, "")

        assertEquals("aurora", item.toSettings().profileBackground)
    }

    @Test
    fun profileBackgroundIsReadFromSyncedSettings() {
        val item = Item(SETTINGS_ID, "setting", buildJsonObject { put("profileBackground", "ocean") }, "")

        assertEquals("ocean", item.toSettings().profileBackground)
    }
}
