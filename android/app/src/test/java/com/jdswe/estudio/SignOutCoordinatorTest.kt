package com.jdswe.estudio

import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SignOutCoordinatorTest {
    @Test fun successfulSignOutStopsBackgroundWork() = runTest {
        var stopped = false
        val coordinator = SignOutCoordinator({ true }) { stopped = true }

        assertTrue(coordinator.signOut())
        assertTrue(stopped)
    }

    @Test fun blockedSignOutLeavesBackgroundWorkRunning() = runTest {
        var stopped = false
        val coordinator = SignOutCoordinator({ false }) { stopped = true }

        assertFalse(coordinator.signOut())
        assertFalse(stopped)
    }
}
