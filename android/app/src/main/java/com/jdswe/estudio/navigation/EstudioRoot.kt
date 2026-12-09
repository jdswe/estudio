package com.jdswe.estudio.navigation

import android.content.Context
import androidx.annotation.StringRes
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.edit
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.jdswe.estudio.EstudioApp
import com.jdswe.estudio.R
import com.jdswe.estudio.platform.FocusController
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.Greeting
import com.jdswe.estudio.domain.Session
import com.jdswe.estudio.domain.firstName
import com.jdswe.estudio.domain.greet
import com.jdswe.estudio.feature.account.AccountScreen
import com.jdswe.estudio.feature.account.AccountViewModel
import com.jdswe.estudio.feature.auth.AuthViewModel
import com.jdswe.estudio.feature.auth.LoginScreen
import com.jdswe.estudio.feature.bit.BitChatScreen
import com.jdswe.estudio.feature.bit.BitViewModel
import com.jdswe.estudio.feature.calendar.CalendarScreen
import com.jdswe.estudio.feature.calendar.CalendarViewModel
import com.jdswe.estudio.feature.files.FilesScreen
import com.jdswe.estudio.feature.files.FilesViewModel
import com.jdswe.estudio.feature.focus.FocusScreen
import com.jdswe.estudio.feature.focus.FocusViewModel
import com.jdswe.estudio.feature.habits.HabitsScreen
import com.jdswe.estudio.feature.habits.HabitsViewModel
import com.jdswe.estudio.feature.home.HomeScreen
import com.jdswe.estudio.feature.home.HomeViewModel
import com.jdswe.estudio.feature.projects.ProjectsScreen
import com.jdswe.estudio.feature.projects.ProjectsViewModel
import com.jdswe.estudio.feature.tasks.TasksScreen
import com.jdswe.estudio.feature.tasks.TasksViewModel
import com.jdswe.estudio.ui.AppBackdrop
import com.jdswe.estudio.ui.Avatar
import com.jdswe.estudio.ui.Bit
import com.jdswe.estudio.ui.BitMood
import com.jdswe.estudio.ui.LocalAvatar
import com.jdswe.estudio.ui.theme.ThemeChoice
import kotlinx.coroutines.delay

private enum class Tab(val route: String, @StringRes val label: Int, val icon: ImageVector) {
    Home("home", R.string.nav_home, Icons.Outlined.Home),
    Tasks("tasks", R.string.nav_tasks, Icons.Outlined.CheckCircle),
    Habits("habits", R.string.nav_habits, Icons.Outlined.LocalFireDepartment),
    Focus("focus", R.string.nav_focus, Icons.Outlined.Timer),
    Account("account", R.string.nav_account, Icons.Outlined.Person),
}

/** Deep-link payload from the OAuth provider; [error] is already a human message or code. */
data class OAuthCallback(val code: String? = null, val error: String? = null)

/** Shows the login until there is a session, then the tabs. */
@Composable
fun EstudioRoot(
    repo: Repository,
    focus: FocusController,
    theme: ThemeChoice = ThemeChoice.System,
    onTheme: (ThemeChoice) -> Unit = {},
    onSignOut: suspend () -> Boolean,
    onDeleteAccount: suspend () -> Boolean = { false },
    oauth: OAuthCallback? = null,
    onOAuthDone: () -> Unit = {},
) {
    val session by repo.session.collectAsState(initial = LOADING)
    val auth: AuthViewModel = viewModel(factory = viewModelFactory { initializer { AuthViewModel(repo) } })
    val form by auth.state.collectAsState()
    var welcome by rememberSaveable { mutableStateOf(true) }
    // #86: who Bit greets. null = the generic launch greeting (nobody signed in).
    var greeting by rememberSaveable { mutableStateOf<Greeting?>(null) }
    var hadSession by rememberSaveable { mutableStateOf<Boolean?>(null) }
    val context = LocalContext.current
    LaunchedEffect(session) {
        val s = session
        if (s == LOADING) return@LaunchedEffect
        val signedIn = s != null
        // Greet right after a sign-in, or on launch with a restored session. A token refresh
        // also emits a new session, but then hadSession is already true, so it never greets.
        val justSignedIn = hadSession == false && signedIn
        val launch = hadSession == null && signedIn && welcome
        if (s != null && (justSignedIn || launch)) {
            greeting = recordGreeting(context, s)
            welcome = true
        }
        if (!signedIn) greeting = null
        hadSession = signedIn
    }
    LaunchedEffect(oauth) {
        if (oauth != null) { auth.oauthCallback(oauth.code, oauth.error); onOAuthDone() }
    }
    Box(Modifier.fillMaxSize()) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            when {
                session == LOADING -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
                session == null || form.busy -> LoginScreen(auth, signedIn = session != null)
                else -> {
                    val container = (LocalContext.current.applicationContext as EstudioApp).container
                    val photo by container.avatars.image.collectAsState()
                    CompositionLocalProvider(LocalAvatar provides photo) {
                        MainScreen(repo, focus, theme, onTheme, account = { AccountViewModel(repo, repo, repo, onSignOut, onDeleteAccount, container.avatars::put) })
                    }
                }
            }
        }
        if (welcome) {
            // While the saved session loads, Bit shows alone; the words fade in once we know who it is.
            val ready = session != LOADING
            val name = session?.let { firstName(it.name) }
            val title = when (greeting) {
                Greeting.First -> if (name != null) stringResource(R.string.welcome_first, name) else stringResource(R.string.welcome_first_anon)
                Greeting.Back -> if (name != null) stringResource(R.string.welcome_back, name) else stringResource(R.string.welcome_back_anon)
                null -> stringResource(R.string.welcome_title)
            }
            val subtitle = stringResource(
                when (greeting) {
                    Greeting.First -> R.string.welcome_first_sub
                    Greeting.Back -> R.string.welcome_back_sub
                    null -> R.string.welcome_subtitle
                },
            )
            WelcomeOverlay(title.takeIf { ready }, subtitle) { welcome = false }
        }
    }
}

/** Remembers on this device that [s]'s account was greeted, and says whether this is the first time. */
private fun recordGreeting(context: Context, s: Session): Greeting {
    val prefs = context.getSharedPreferences("welcome", Context.MODE_PRIVATE)
    val seen = prefs.getString("greeted", "").orEmpty().split('\n').filter { it.isNotBlank() }
    val (greeting, next) = greet(seen, s.userId + ":" + s.method)
    prefs.edit { putString("greeted", next.joinToString("\n")) }
    return greeting
}

/**
 * A short Bit greeting when the app opens or someone signs in (#86). A tap, any key or Skip
 * closes it, and it holds still when the system turns animations off.
 */
@Composable
private fun WelcomeOverlay(title: String?, subtitle: String, onDone: () -> Unit) {
    val context = LocalContext.current
    val focusRequester = remember { FocusRequester() }
    val accent = MaterialTheme.colorScheme.primary
    val background = MaterialTheme.colorScheme.background
    val surface = MaterialTheme.colorScheme.surface
    val outline = MaterialTheme.colorScheme.outlineVariant
    val reduced = remember {
        android.provider.Settings.Global.getFloat(
            context.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f,
        ) == 0f
    }
    LaunchedEffect(focusRequester) { focusRequester.requestFocus() }
    // The clock starts once there is something to read.
    LaunchedEffect(title != null) {
        if (title == null) return@LaunchedEffect
        delay(if (reduced) 900 else 1800)
        onDone()
    }
    Box(
        Modifier.fillMaxSize()
            .background(Brush.radialGradient(listOf(accent.copy(alpha = 0.18f), background)))
            .clickable { onDone() }
            .onPreviewKeyEvent { event ->
                if (event.type == KeyEventType.KeyDown) {
                    onDone()
                    true
                } else {
                    false
                }
            }
            .focusRequester(focusRequester)
            .focusable(),
        contentAlignment = Alignment.Center,
    ) {
        WelcomeDots(accent)
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 24.dp).widthIn(max = 380.dp)
                .semantics { liveRegion = LiveRegionMode.Polite }
                .clip(RoundedCornerShape(32.dp))
                .background(surface.copy(alpha = 0.96f))
                .border(1.dp, outline.copy(alpha = 0.75f), RoundedCornerShape(32.dp))
                .padding(horizontal = 24.dp, vertical = 30.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(Modifier.size(184.dp), contentAlignment = Alignment.Center) {
                Box(
                    Modifier.size(176.dp)
                        .background(Brush.radialGradient(listOf(accent.copy(alpha = 0.22f), Color.Transparent)), CircleShape),
                )
                Bit(BitMood.Happy, Modifier.size(156.dp), waving = !reduced)
            }
            AnimatedVisibility(
                visible = title != null,
                enter = if (reduced) EnterTransition.None else fadeIn(tween(220)),
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Spacer(Modifier.height(12.dp))
                    Text(
                        title.orEmpty(),
                        textAlign = TextAlign.Center,
                        fontSize = 27.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.7).sp,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        subtitle,
                        textAlign = TextAlign.Center,
                        fontSize = 14.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.height(8.dp))
                    TextButton(onClick = onDone) { Text(stringResource(R.string.welcome_skip)) }
                }
            }
        }
    }
}

@Composable
private fun WelcomeDots(color: Color) {
    val dotColor = color.copy(alpha = 0.13f)
    Canvas(Modifier.fillMaxSize()) {
        val spacing = 26.dp.toPx()
        val radius = 1.2.dp.toPx()
        var y = spacing / 2f
        while (y < size.height) {
            var x = spacing / 2f
            while (x < size.width) {
                drawCircle(dotColor, radius, Offset(x, y))
                x += spacing
            }
            y += spacing
        }
    }
}

private val LOADING = Session("", "", 0, "", "")

/** A tab tap only navigates when it actually changes the current destination. */
internal fun shouldNavigate(currentRoute: String?, targetRoute: String): Boolean = currentRoute != targetRoute

@Composable
private fun MainScreen(repo: Repository, focus: FocusController, theme: ThemeChoice, onTheme: (ThemeChoice) -> Unit, account: () -> AccountViewModel) {
    // Bring this account's data up to date once it is shown.
    LaunchedEffect(Unit) { repo.sync() }
    val nav = rememberNavController()
    val current by nav.currentBackStackEntryAsState()
    Box(Modifier.fillMaxSize()) {
        AppBackdrop(Modifier.fillMaxSize())
        Scaffold(
            containerColor = Color.Transparent,
            bottomBar = {
                NavigationBar(containerColor = Color.Transparent, tonalElevation = 0.dp) {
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
                            icon = {
                                if (tab == Tab.Account && LocalAvatar.current != null) Avatar("", 26.dp)
                                else Icon(tab.icon, contentDescription = null)
                            },
                            label = { Text(stringResource(tab.label)) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = MaterialTheme.colorScheme.primary,
                                selectedTextColor = MaterialTheme.colorScheme.primary,
                                indicatorColor = MaterialTheme.colorScheme.primaryContainer,
                                unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            ),
                        )
                    }
                }
            }
        ) { pad ->
            // Top-level tabs switch instantly: the default 700 ms fade keeps the previous
            // screen drawn on top of Home and looks like a stuck screen (#47).
            NavHost(
                nav, startDestination = Tab.Home.route, modifier = Modifier.padding(pad).consumeWindowInsets(pad),
                enterTransition = { fadeIn(tween(180)) + slideInHorizontally(tween(220)) { it / 10 } },
                exitTransition = { fadeOut(tween(140)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { fadeOut(tween(140)) + slideOutHorizontally(tween(220)) { it / 10 } },
            ) {
                composable(Tab.Home.route) { HomeScreen(viewModel(factory = viewModelFactory { initializer { HomeViewModel(repo, repo) } }), onOpenTasks = { nav.navigate(Tab.Tasks.route) }, onOpenHabits = { nav.navigate(Tab.Habits.route) }, onOpenCalendar = { nav.navigate("calendar") }, onOpenBit = { nav.navigate("bit") }, onOpenFiles = { nav.navigate("files") }, onOpenProjects = { nav.navigate("projects") }) }
                composable(Tab.Tasks.route) { TasksScreen(viewModel(factory = viewModelFactory { initializer { TasksViewModel(repo) } })) }
                composable(Tab.Habits.route) { HabitsScreen(viewModel(factory = viewModelFactory { initializer { HabitsViewModel(repo) } })) }
                composable(Tab.Focus.route) { FocusScreen(viewModel(factory = viewModelFactory { initializer { FocusViewModel(repo, focus) } })) }
                composable(Tab.Account.route) { AccountScreen(viewModel(factory = viewModelFactory { initializer { account() } }), theme, onTheme) }
                composable("calendar") { CalendarScreen(viewModel(factory = viewModelFactory { initializer { CalendarViewModel(repo) } }), onBack = { nav.popBackStack() }) }
                composable("projects") { ProjectsScreen(viewModel(factory = viewModelFactory { initializer { ProjectsViewModel(repo) } }), onBack = { nav.popBackStack() }) }
                composable("files") { FilesScreen(viewModel(factory = viewModelFactory { initializer { FilesViewModel(repo) } }), onBack = { nav.popBackStack() }) }
                composable("bit") {
                    val app = LocalContext.current.applicationContext as EstudioApp
                    BitChatScreen(
                        viewModel(factory = viewModelFactory { initializer { BitViewModel(repo, repo, app.container.bitChat) } }),
                        onBack = { nav.popBackStack() },
                    )
                }
            }
        }
    }
}
