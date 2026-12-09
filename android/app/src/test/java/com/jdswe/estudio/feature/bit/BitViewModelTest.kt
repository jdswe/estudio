package com.jdswe.estudio.feature.bit

import com.jdswe.estudio.data.BitChatStore
import com.jdswe.estudio.domain.ChatMessage
import com.jdswe.estudio.domain.Item
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.SETTINGS_ID
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.mockito.Mockito.doAnswer
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import org.mockito.Mockito.anyList

@OptIn(ExperimentalCoroutinesApi::class)
class BitViewModelTest {
    @Test
    fun syncedProfileNameIsIncludedAndRefreshedWithoutLosingFirstRequest() = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        try {
            val repo = mock(Repository::class.java)
            val store = mock(BitChatStore::class.java)
            val settings = MutableStateFlow(listOf(setting("Ada")))
            `when`(repo.observe("setting")).thenReturn(settings)
            `when`(repo.observe("task")).thenReturn(flowOf(emptyList()))
            `when`(repo.observe("class")).thenReturn(flowOf(emptyList()))
            `when`(repo.observe("project")).thenReturn(flowOf(emptyList()))
            `when`(repo.observe("note")).thenReturn(flowOf(emptyList()))
            `when`(repo.observe("chat")).thenReturn(flowOf(emptyList()))
            `when`(store.device).thenReturn("test-device")
            `when`(store.load()).thenReturn(emptyList<ChatMessage>())

            val requests = mutableListOf<List<JsonObject>>()
            val reply = buildJsonObject { put("content", JsonArray(emptyList())) }
            doAnswer { invocation ->
                requests += invocation.getArgument<List<JsonObject>>(0).toList()
                reply
            }.`when`(repo).bit(anyList())
            doAnswer { Unit }.`when`(repo).sync()

            val viewModel = BitViewModel(repo, repo, store)
            advanceUntilIdle()

            viewModel.send("First request")
            advanceUntilIdle()
            assertTrue(context(requests.last()[0]).contains("The user is called Ada: call them that."))
            assertEquals("First request", requests.last()[0]["content"]!!.jsonArray[1].jsonObject["text"]!!.jsonPrimitive.contentOrNull)

            settings.value = listOf(setting("Bit"))
            advanceUntilIdle()
            viewModel.send("Follow-up request")
            advanceUntilIdle()

            assertTrue(context(requests.last()[0]).contains("The user is called Bit: call them that."))
            assertEquals("First request", requests.last()[0]["content"]!!.jsonArray[1].jsonObject["text"]!!.jsonPrimitive.contentOrNull)
            assertEquals("Follow-up request", requests.last().last()["content"]!!.jsonArray[0].jsonObject["text"]!!.jsonPrimitive.contentOrNull)
        } finally {
            Dispatchers.resetMain()
        }
    }

    private fun setting(name: String) = Item(
        SETTINGS_ID,
        "setting",
        buildJsonObject { put("name", name) },
        "",
    )

    private fun context(message: JsonObject): String =
        message["content"]!!.jsonArray[0].jsonObject["text"]!!.jsonPrimitive.contentOrNull.orEmpty()
}
