package com.jdswe.estudio.ui

import androidx.annotation.StringRes
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.jdswe.estudio.R
import com.jdswe.estudio.data.FocusController
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.auth.Session
import com.jdswe.estudio.ui.theme.ThemeChoice

private enum class Tab(val route: String, @StringRes val label: Int, val icon: ImageVector) {
    Home("home", R.string.nav_home, Icons.Outlined.Home),
    Tasks("tasks", R.string.nav_tasks, Icons.Outlined.CheckCircle),
    Habits("habits", R.string.nav_habits, Icons.Outlined.LocalFireDepartment),
    Focus("focus", R.string.nav_focus, Icons.Outlined.Timer),
    Account("account", R.string.nav_account, Icons.Outlined.Person),
}

/** Shows the login until there is a session, then the tabs. */
@Composable
fun EstudioRoot(repo: Repository, focus: FocusController, theme: ThemeChoice = ThemeChoice.System, onTheme: (ThemeChoice) -> Unit = {}) {
    val session by repo.session.collectAsState(initial = LOADING)
    val auth: AuthViewModel = viewModel(factory = viewModelFactory { initializer { AuthViewModel(repo) } })
    val form by auth.state.collectAsState()
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        when {
            session == LOADING -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
            session == null || form.busy -> LoginScreen(auth, signedIn = session != null)
            else -> MainScreen(viewModel(factory = viewModelFactory { initializer { MainViewModel(repo) } }), repo, focus, theme, onTheme)
        }
    }
}

private val LOADING = Session("", "", 0, "", "")

/** A tab tap only navigates when it actually changes the current destination. */
internal fun shouldNavigate(currentRoute: String?, targetRoute: String): Boolean = currentRoute != targetRoute

@Composable
private fun MainScreen(vm: MainViewModel, repo: Repository, focus: FocusController, theme: ThemeChoice, onTheme: (ThemeChoice) -> Unit) {
    val nav = rememberNavController()
    val current by nav.currentBackStackEntryAsState()
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                Tab.entries.forEach { tab ->
                    NavigationBarItem(
                        selected = current?.destination?.route == tab.route,
                        onClick = {
                            if (shouldNavigate(current?.destination?.route, tab.route)) {
                                nav.navigate(tab.route) {
                                    popUpTo(nav.graph.findStartDestination().id) { saveState = true }
                                    launchSingleTop = true; restoreState = true
                                }
                            }
                        },
                        icon = { Icon(tab.icon, contentDescription = null) },
                        label = { Text(stringResource(tab.label)) },
                    )
                }
            }
        },
    ) { pad ->
        // Top-level tabs switch instantly: the default 700 ms fade keeps the previous
        // screen drawn on top of Home and looks like a stuck screen (#47).
        NavHost(
            nav, startDestination = Tab.Home.route, modifier = Modifier.padding(pad),
            enterTransition = { EnterTransition.None },
            exitTransition = { ExitTransition.None },
            popEnterTransition = { EnterTransition.None },
            popExitTransition = { ExitTransition.None },
        ) {
            composable(Tab.Home.route) { HomeScreen(vm, onOpenTasks = { nav.navigate(Tab.Tasks.route) }, onOpenHabits = { nav.navigate(Tab.Habits.route) }, onOpenCalendar = { nav.navigate("calendar") }) }
            composable(Tab.Tasks.route) { TasksScreen(vm) }
            composable(Tab.Habits.route) { HabitsScreen(vm) }
            composable(Tab.Focus.route) { FocusScreen(viewModel(factory = viewModelFactory { initializer { FocusViewModel(repo, focus) } })) }
            composable(Tab.Account.route) { AccountScreen(vm, theme, onTheme) }
            composable("calendar") { CalendarScreen(viewModel(factory = viewModelFactory { initializer { CalendarViewModel(repo) } }), onBack = { nav.popBackStack() }) }
        }
    }
}
