package com.jdswe.estudio.navigation

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RootNavigationTest {
    @Test fun tappingTheCurrentTabDoesNotNavigate() {
        assertFalse(shouldNavigate("home", "home"))
    }

    @Test fun tappingAnotherTabNavigates() {
        assertTrue(shouldNavigate("home", "tasks"))
    }

    @Test fun navigatingWithoutACurrentRouteIsAllowed() {
        assertTrue(shouldNavigate(null, "home"))
    }
}
