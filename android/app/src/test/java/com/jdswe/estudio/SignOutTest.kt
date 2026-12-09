package com.jdswe.estudio

import com.jdswe.estudio.domain.PendingAccountEditsException
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.SyncState
import com.jdswe.estudio.domain.Session
import com.jdswe.estudio.data.auth.SessionStore
import com.jdswe.estudio.data.local.ItemDao
import com.jdswe.estudio.data.local.ItemEntity
import com.jdswe.estudio.data.remote.ApiException
import com.jdswe.estudio.data.remote.AuthResponse
import com.jdswe.estudio.data.remote.AuthUser
import com.jdswe.estudio.data.remote.ItemRow
import com.jdswe.estudio.data.remote.SupabaseApi
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import org.junit.Assert.*
import org.junit.Test
import org.mockito.Mockito.*
import java.io.IOException

class SignOutTest {
    private val dao = mock(ItemDao::class.java)
    private val api = mock(SupabaseApi::class.java)
    private val store = mock(SessionStore::class.java)
    private val session = Session("access", "refresh", 0, "owner", "", "")
    private val edits = listOf(ItemEntity("task", "task", "{}", false, SessionStore.EPOCH, true))

    private fun repository(): Repository {
        `when`(api.json).thenReturn(Json)
        `when`(store.session).thenReturn(emptyFlow())
        return Repository(dao, api, store)
    }

    @Test fun offlineWithEditsKeepsSessionAndRows() = runTest {
        val repo = repository()
        `when`(store.current()).thenReturn(session)
        `when`(dao.dirty()).thenReturn(edits)
        `when`(api.refresh("refresh")).thenAnswer { throw IOException("offline") }
        assertFalse(repo.signOut())
        assertEquals(SyncState.Offline, repo.syncState.value)
        verify(store, never()).clear()
        verify(dao, never()).clear()
    }

    @Test fun failedPushRetainsEditsUntilRetrySucceeds() = runTest {
        val repo = repository()
        val rows = listOf(ItemRow("task", "owner", "task", JsonObject(emptyMap()), false, SessionStore.EPOCH))
        `when`(store.current()).thenReturn(session.copy(expiresAt = Long.MAX_VALUE))
        `when`(store.lastPull()).thenReturn(SessionStore.EPOCH)
        var pending = edits
        `when`(dao.dirty()).thenAnswer { pending }
        doAnswer { pending = emptyList(); Unit }.`when`(dao).markCleanOne("task", SessionStore.EPOCH)
        doAnswer { throw IOException("offline") }.doAnswer { Unit }.`when`(api).push("access", rows)

        assertFalse(repo.signOut())
        assertEquals(edits, pending)
        verify(dao, never()).clear()
        verify(store, never()).clear()
        assertTrue(repo.signOut())
        verify(dao).markCleanOne("task", SessionStore.EPOCH)
        verify(dao).clear()
        verify(store).clear()
    }

    @Test fun noPendingEditsAllowsSignOut() = runTest {
        val repo = repository()
        `when`(store.current()).thenReturn(session)
        `when`(dao.dirty()).thenReturn(emptyList())
        assertTrue(repo.signOut())
        verify(dao).clear()
        verify(store).clear()
    }

    @Test fun expiredCredentialsKeepEditsForTheirOwner() = runTest {
        val repo = repository()
        `when`(store.current()).thenReturn(session)
        `when`(dao.dirty()).thenReturn(edits)
        `when`(api.refresh("refresh")).thenAnswer { throw ApiException("expired", 401) }
        assertFalse(repo.signOut())
        verify(store).requireSignIn("owner:email")
        verify(dao, never()).clear()

        `when`(store.pendingOwner()).thenReturn("owner:email")
        val auth = AuthResponse("token", "refresh", user = AuthUser("other"))
        `when`(api.signIn("other", "password")).thenReturn(auth)
        assertTrue(runCatching { repo.signIn("other", "password") }.exceptionOrNull() is PendingAccountEditsException)
        verify(dao, never()).clear()
    }

    @Test fun deleteAccountClearsThePhoneOnlyAfterTheServerConfirms() = runTest {
        val repo = repository()
        val fresh = session.copy(expiresAt = System.currentTimeMillis() + 3_600_000)
        `when`(store.current()).thenReturn(fresh)
        assertTrue(repo.deleteAccount())
        verify(api).deleteAccount("access", "email")
        verify(dao).clear()
        verify(store).clear()
    }

    @Test fun deleteAccountFailureKeepsEverything() = runTest {
        val repo = repository()
        val fresh = session.copy(expiresAt = System.currentTimeMillis() + 3_600_000)
        `when`(store.current()).thenReturn(fresh)
        `when`(api.deleteAccount("access", "email")).thenThrow(IllegalStateException("server refused"))
        assertFalse(repo.deleteAccount())
        verify(dao, never()).clear()
        verify(store, never()).clear()
    }
}
