package com.jdswe.estudio

import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.TaskGroup
import com.jdswe.estudio.domain.dayScore
import com.jdswe.estudio.domain.group
import com.jdswe.estudio.domain.streak
import com.jdswe.estudio.domain.weekStart
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class SyncRulesTest {
    @Test fun `remote item is applied when there is no local copy`() =
        assertTrue(Repository.shouldApplyRemote(null, null, "2026-12-04T10:00:00Z"))

    @Test fun `local unpushed edits are never overwritten`() =
        assertFalse(Repository.shouldApplyRemote(true, "2026-12-04T09:00:00Z", "2026-12-04T10:00:00Z"))

    @Test fun `newer remote wins over a clean local copy`() =
        assertTrue(Repository.shouldApplyRemote(false, "2026-12-04T09:00:00Z", "2026-12-04T10:00:00+00:00"))

    @Test fun `older remote is ignored`() =
        assertFalse(Repository.shouldApplyRemote(false, "2026-12-04T11:00:00Z", "2026-12-04T10:00:00.123456+00:00"))

    @Test fun `postgres offsets are normalized`() =
        assertEquals("2026-12-04T10:00:00.123Z", Repository.normalize("2026-12-04T10:00:00.123+00:00"))
}

class DomainRulesTest {
    private val friday = LocalDate.of(2026, 12, 4)
    private fun task(due: LocalDate?) = Task("1", "t", "", due, "", 2, "", false)

    @Test fun `week starts on monday`() = assertEquals(LocalDate.of(2026, 11, 30), weekStart(friday))

    @Test fun `tasks are grouped like the web`() {
        assertEquals(TaskGroup.Overdue, group(task(friday.minusDays(1)), friday))
        assertEquals(TaskGroup.Today, group(task(friday), friday))
        assertEquals(TaskGroup.ThisWeek, group(task(friday.plusDays(2)), friday))
        assertEquals(TaskGroup.Later, group(task(friday.plusDays(3)), friday))
        assertEquals(TaskGroup.NoDate, group(task(null), friday))
    }

    @Test fun `streak counts back from yesterday when today is not checked`() {
        val days = setOf(friday.minusDays(1), friday.minusDays(2), friday.minusDays(4))
        assertEquals(2, streak(days, friday))
        assertEquals(3, streak(days + friday, friday))
        assertEquals(0, streak(emptySet(), friday))
    }

    @Test fun `day score averages only the parts that exist`() {
        assertEquals(0, dayScore(0, 8, 0, 0, 0, 0))
        assertEquals(50, dayScore(4, 8, 0, 0, 0, 0))
        assertEquals(42, dayScore(2, 8, 1, 2, 1, 2)) // (0.25 + 0.5 + 0.5) / 3
        assertEquals(100, dayScore(10, 8, 1, 1, 1, 1))
    }
}
