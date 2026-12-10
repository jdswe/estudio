/* Textos de la app en inglés (por defecto), español y portugués. Uso: T("clave", {n: 3}) */
var D = {
  en: {
    dg_add_part: "Participant", dg_add_msg: "Message", dg_new_part: "New participant", dg_new_msg: "message", dg_part: "Selected participant", dg_msg: "Selected message", dg_kind: "Type", dg_kind_participant: "Box", dg_kind_actor: "Person", dg_msg_to: "Message to…", dg_from: "From", dg_to: "To", dg_arrow_kind: "Arrow", dg_arrow_call: "→ Call", dg_arrow_reply: "⇢ Reply", dg_arrow_async: "→ Async", dg_arrow_lost: "→ Lost (×)", dg_up: "Earlier", dg_down: "Later", dg_seq_hint: "Click a participant or a message to edit it.", dg_msgs_locked: "Some messages are written in a way the visual editor can't read, so messages can only be edited as code.", dg_code: "Code", dg_visual: "Visual", dg_add_ent: "Entity", dg_add_rel: "Relationship", dg_new_ent: "ENTITY", dg_new_rel: "has", dg_new_attr: "field", dg_ent: "Selected entity", dg_ent_name: "Entity name", dg_rel_to: "Relate to…", dg_attrs: "Attributes", dg_attr_type: "Type", dg_attr_name: "Name", dg_attr_key: "Key", dg_attr_add: "Attribute", dg_attrs_locked: "This entity's attributes are written in a way the visual editor can't read; edit them as code.", dg_rel: "Selected relationship", dg_card_from: "Cardinality at the start", dg_card_to: "Cardinality at the end", dg_card_one: "Exactly one (1)", dg_card_zeroOne: "Zero or one (0..1)", dg_card_many: "One or more (1..*)", dg_card_zeroMany: "Zero or more (0..*)", dg_line: "Line", dg_line_solid: "Identifying (solid)", dg_line_dashed: "Non-identifying (dashed)", dg_rel_label: "Relationship name", dg_rels_locked: "Some relationships are written in a way the visual editor can't read, so relationships can only be edited as code.", dg_er_hint: "Click an entity or a relationship to edit it.", dg_add_cls: "Class", dg_new_cls: "NewClass", dg_cls: "Selected class", dg_cls_name: "Class name", dg_cls_hint: "Click a class or a relation to edit it.", dg_members: "Attributes and methods", dg_member: "Member", dg_member_ph: "+String name or +save() bool", dg_member_add: "Member", dg_new_member: "+String field", dg_member_tip: "Methods have (). Visibility: + public, - private, # protected.", dg_members_locked: "This class is also written in a way the visual editor can't read; edit its members as code.", dg_ck_inherit: "Inheritance", dg_ck_compose: "Composition", dg_ck_aggregate: "Aggregation", dg_ck_assoc: "Association", dg_ck_link: "Link", dg_ck_depend: "Dependency", dg_ck_realize: "Realization", dg_ck_dashed: "Dashed link", dg_only_flow: "Visual editing works with flowcharts, sequence, ER and class diagrams for now", dg_add: "Box", dg_new_box: "New step", dg_hint: "Click a box or an arrow to edit it.", dg_box: "Selected box", dg_arrow: "Selected arrow", dg_text: "Text", dg_arrow_text: "Arrow text (optional)", dg_shape: "Shape", dg_next: "Next step", dg_connect: "Connect to…", dg_dir: "Direction", dg_dir_td: "↓ Top to bottom", dg_dir_lr: "→ Left to right", dg_code_only: "{n} lines stay as code (groups, styles…)", dg_shape_rect: "Box", dg_shape_round: "Rounded", dg_shape_stadium: "Pill", dg_shape_diamond: "Decision", dg_shape_circle: "Circle", dg_shape_subroutine: "Subroutine", dg_shape_cylinder: "Database", dg_shape_hexagon: "Hexagon", dg_shape_flag: "Flag",
    locale: "en-US",
    tools: "Tools", brand_head: "Study with focus. Never miss a deadline.", brand_tag: "Pomodoro, tasks, calendar and habits in one calm place, synced between your phone and computer.", feat_1: "Focus timer with ambient lofi", feat_2: "A calendar that shows your free time", feat_3: "Tasks organized by week", auth_in_t: "Welcome back", auth_in_s: "Sign in to continue to your study space.", auth_up_t: "Create your account", auth_up_s: "It's free, and your data is private to you.", your_name: "Your name", email_ph: "you@email.com", show: "Show", hide: "Hide", forgot: "Forgot password?", reset_sent: "Check your email for a link to reset your password.", need_email: "Type your email first.", or: "or", offline: "Continue without an account", offline_note: "Without an account, your data stays only on this device.", back_login: "Back to sign in", new_pw_t: "Set a new password", pw_changed: "Password updated", confirmed: "Email confirmed. Welcome!", kpi_focus: "Focus today", kpi_min: "Minutes focused", kpi_streak: "Study streak", kpi_week: "Due this week", of_goal: "Daily goal: {n}", week_total: "This week: {t}", days_n: "{n} days", day_1: "1 day", close: "Close", radio_video: "Show video", radio_small: "Hide video", bit_new: "New chat", fu_quiz: "Quiz me", fu_quiz_t: "Give me a 5-question quiz on this, one question at a time.", fu_cards: "Flashcards", fu_cards_t: "Turn this into flashcards (Q:/A:) and save them as a note.", fu_diagram: "Diagram", fu_diagram_t: "Make a diagram that explains this and save it.", fu_simple: "Simpler", fu_simple_t: "Explain it again more simply, with an example.", hero_today: "Today's progress", hero_great: "Amazing", hero_good: "Good", hero_going: "On your way", hero_start: "Let's start", hero_pomos: "{a}/{b} pomodoros", hero_tasks: "{a}/{b} tasks", hero_habits: "{a}/{b} habits", hero_ask: "Ask Bit", hero_ask_d: "Plan your day, summarize a PDF or organize your tasks.", hero_ask_btn: "Ask now", side_open: "Expand menu", side_close: "Collapse menu", set_n_account: "Account", set_n_data: "Data & backup", set_g_personal: "Personal", set_g_study: "Study", set_g_general: "General", set_d_account: "Your account and sync between devices.", set_d_appearance: "Language, theme, background and colors.", set_d_profile: "Your name and how you use Estudio.", set_d_focus: "Pomodoro lengths and goals.", set_d_calendar: "Hours shown in your calendar.", set_d_clock: "The full-screen clock for your desk.", set_d_notif: "Reminders for classes and deadlines.", set_d_data: "Back up or move your data.", cmd_new_task: "New task", cmd_ph: "Search tasks, notes, projects or type a command", cmd_f_all: "All", cmd_f_tasks: "Tasks", cmd_f_files: "Files", cmd_f_projects: "Projects", cmd_f_calendar: "Calendar", cmd_g_act: "Actions", cmd_g_tasks: "Tasks", cmd_g_files: "Files", cmd_g_projects: "Projects", cmd_g_calendar: "Upcoming", cmd_action: "Action", cmd_diagram: "Diagram", cmd_folder: "Folder", cmd_ask_bit: "Ask Bit", cmd_none: "Nothing found", cmd_none_d: "Your search didn't match anything. Try other words or create a note with it.", cmd_clear: "Clear search", cmd_k_close: "close", cmd_k_nav: "navigate", cmd_k_open: "open", cmd_k_filter: "filter", search: "Search", new_event: "New event", notebook: "Notebook", nc_notebook: "Handwrite with pen or finger on lined, grid or dotted pages.", ink_pen: "Pen", ink_hl: "Highlighter", ink_eraser: "Eraser", ink_paper: "Paper", paper_lined: "Lined", paper_grid: "Grid", paper_dots: "Dots", paper_blank: "Blank", undo: "Undo", redo: "Redo", ink_addpage: "Add page", ink_delpage: "Delete page", ink_delpage_q: "Delete this page?", bit_folder: "Folder ready", bit_diagram: "Diagram created", tree_toggle: "Show/hide folders", full_screen: "Full screen (Esc to exit)", dl_md: "Download .md", dl_pdf: "Save as PDF", dl_popup: "Allow pop-ups to export the PDF.", bit_free: "Free AI · Groq", bg_dusk: "Dusk", bg_candy: "Candy", bg_mint: "Mint", bg_nebula: "Nebula", bg_dots: "Dots", bg_paper: "Notebook", fc_tap: "Tap to see the answer", bit_do_study: "Study summary", bit_do_study_t: "Make a study note from this: summary, key concepts, flashcards and a self-quiz.", bit_do_cards: "Flashcards", bit_do_cards_t: "Make flashcards from this so I can review it.", bit_do_tasks: "Extract tasks & dates", bit_do_tasks_t: "Read this and put the assignments, deadlines and meetings in my app.", nav_notes: "Files", sub_notes: "Folders with notes, whiteboards and diagrams.", nc_title: "Create", nc_new: "New", nc_note: "Markdown text: class notes, docs, summaries.", nc_board: "Free drawing with Excalidraw.", diagrams: "Diagrams", docs: "Documents", dg_er: "Database (ER)", dgd_er: "Tables, keys and relationships.", dg_klass: "UML class", dgd_klass: "Classes, attributes, inheritance.", dg_usecase: "Use cases", dgd_usecase: "Actors and what they do in the system.", dg_sequence: "Sequence", dgd_sequence: "Messages between components over time.", dg_flow: "Flowchart", dgd_flow: "Steps, decisions and loops.", dg_state: "State machine", dgd_state: "States and transitions.", dg_arch: "Architecture", dgd_arch: "Services, clients and databases.", dg_gantt: "Gantt", dgd_gantt: "Project schedule.", diagram_err: "Syntax error:", syntax: "Syntax", loading: "Loading…", cancel: "Cancel", mode: "Mode", mode_d: "Adapts menus, home and templates to how you work.", mode_student: "Student", mode_student_d: "Classes, assignments, habits and study sessions.", mode_engineer: "Engineer", mode_engineer_d: "Projects first, diagrams (UML, ER, architecture) and boards.", mode_set: "{m} mode on", area: "Area / repo", lib_empty: "Empty. Create a folder, then notes, whiteboards or diagrams inside it.", bit_talk: "Chat", bit_task: "Task added", bit_done: "Task done", bit_updated: "Task updated", bit_event: "Calendar block", bit_project: "Project created", bit_note: "Note saved", bit_need_acct: "Sign in to chat with Bit: the AI needs your account.", bit_offline: "You're offline.", bit_doc_default: "Organize this document in the app.", bit_hi: "Hi{n}! I'm Bit.", bit_intro: "Tell me what you have to do, paste your syllabus or attach a PDF, and I'll put it in your tasks, calendar, projects and notes.", bit_s1: "What do I have pending this week?", bit_s2: "Tomorrow at 3 pm I have a group meeting for the Databases project", bit_s3: "Plan my study sessions for the next exam", bit_s4: "Create a project for my final software project with its steps", bit_ph: "Message Bit…", bit_clear: "New chat", bit_clear_q: "Start a new chat? This conversation will be deleted from this device.", bit_note_ask: "Read this note and organize what it says: tasks, dates and anything I should remember.", bit_reading: "Reading file…", bit_no_text: "Couldn't read text from that file.", bit_refusal: "I can't help with that one. Try asking another way.", bit_err: "Bit couldn't answer right now. Try again in a moment.", bit_err_key: "Bit isn't connected to an AI yet. Free option with no card: create a key at console.groq.com and add it as GROQ_API_KEY in Supabase → Edge Functions → Secrets.", bit_cut: "The free plan reads about the first 6 pages of a file; split long PDFs.", bit_err_badkey: "The AI key saved in Supabase isn't valid. Check {p}.", bit_err_rate: "Too many messages at once. Wait a few seconds.", bit_err_auth: "Your session expired. Sign in again.", bit_err_long: "That's too long for one message. Try a smaller file.", bit_err_deploy: "Bit's server function isn't installed yet.", ai_model: "AI model", ai_model_d: "Groq is free with no card (daily limit); Gemini and Claude Haiku need their own keys.", background: "Background", background_d: "Pick the mood of your workspace.", accent: "Accent color", accent_d: "Buttons, highlights and the timer.", bg_plain: "Plain", bg_aurora: "Aurora", bg_sunset: "Sunset", bg_ocean: "Ocean", bg_forest: "Forest", bg_grid: "Blueprint", bg_landscape: "Landscape", new_folder: "New folder", edit_folder: "Folder", folder_ph: "e.g. Semester 5 / Databases", inside: "Inside", root: "All files", subfolder: "Subfolder", t_del_folder: "Delete this folder? Its notes and whiteboards move to the parent folder.", note: "Note", move_to: "Move to folder", mode_edit: "Write", mode_split: "Split", mode_preview: "Read", nav_projects: "Projects", nav_board: "Whiteboard", nav_more: "More", projects: "Projects", sub_projects: "Boards to move work from to-do to done.", new_project: "New project", edit_project: "Edit project", no_projects: "No projects yet. Create one to organize tasks, notes and whiteboards together.", project: "Project", status: "Status", st_todo: "To do", st_doing: "In progress", st_done: "Done", drop_here: "Drop tasks here", x_of_y: "{a} of {b} done", name: "Name", description: "Description", project_ph: "e.g. Database final project", t_del_project: "Delete this project? Its tasks stay in Tasks.", no_project: "No project", search_notes: "Search notes", untitled: "Untitled", empty_note: "Empty note", no_notes: "No notes yet. Write your first one.", no_results: "No results.", pick_note: "Pick a note or create a new one.", new_note: "New note", note_ph: "Start writing…  # title, - list, - [ ] to-do, **bold**", pin: "Pin", preview: "Preview", delete: "Delete", saved: "Saved", just_now: "just now", min_ago: "{n} min ago", h_ago: "{n} h ago", t_del_note: "Delete this note?", sub_board: "Draw diagrams, mind maps and sketches.", new_board: "New whiteboard", no_boards: "No whiteboards yet. Create one to draw and study visually.", n_shapes: "{n} shapes", t_del_board: "Delete this whiteboard?", meeting: "Meeting", meet_link: "Meeting link (optional)", join: "Join", live: "live", bit_tracks: "Bit's lofi", live_radio: "Live radio", all_music: "All music", radio_stop: "Stop radio", auth_prev: "Now · ready for a 25-min pomodoro", guest_short: "Guest", streak_d: "Consecutive days with a pomodoro", overdue_x: "{n} overdue", all_clear: "Nothing overdue", schedule_today: "Today's schedule", sched_empty: "No classes or blocks today. Plan your time in the calendar.", free_time: "Free time", due_label: "Deadline", open_focus: "Open focus", assistant: "Bit · your assistant", habits_today: "Habits today", activity: "Activity today", act_empty: "Nothing yet. Finish a pomodoro to log your first session.", act_pomo: "Pomodoro · {s}", act_done: "Completed · {t}", act_habit: "Habit · {t}", general: "General", sub_tasks: "{n} open · {l} overdue", sub_cal: "Plan your week and see when you're free.", sub_habits: "Small daily wins add up.", sub_settings: "Account, appearance and preferences.", sub_focus: "One task at a time.", appearance: "Appearance", theme: "Theme", theme_system: "System", theme_light: "Light", theme_dark: "Dark", lang_d: "Language used across the app.", theme_d: "Follow your device or choose one.", guest_t: "You're using Estudio without an account", guest_d: "Sign in to sync your data across devices.", sign_in_btn: "Sign in or create account", focus_set: "Focus timer", profile: "Profile", name_d: "What should Bit call you?", clock_set: "Clock mode", clock_d: "Full-screen clock that stays on while you study.", notif: "Notifications", data_d: "Download a backup or import tasks.", fs_d: "Hide the browser bars.", music: "Music", sync_now: "Sync now", edit: "Edit", n_due: "{n} due",
    nav_home: "Home", nav_focus: "Focus", nav_tasks: "Tasks", nav_cal: "Calendar", nav_habits: "Habits", nav_settings: "Settings",
    clock_btn: "Clock", today: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday", morning: "Morning", afternoon: "Afternoon", night: "Night",
    phase_amanecer: "dawn", phase_dia: "day", phase_atardecer: "sunset", phase_noche: "night",
    now_label: "Now", until: "until", next_class: "Next", in_time: "in {t}", no_classes: "Nothing scheduled",
    pomodoros: "pomodoros", min_focus: "min focus", streak: "streak", habits_n: "Habits: {a}/{b}",
    tile_pomo: "Pomodoro", tile_pomo_run: "{t} running", tile_pomo_start: "Start focus", tile_clock: "Clock mode", tile_clock_sub: "Always on",
    tile_task: "New task", tile_task_sub: "With a due date", tile_habits: "Habits", tile_habits_sub: "{a} of {b} today",
    upcoming: "Upcoming deadlines", see_all: "See all", nothing_pending: "Nothing pending. Enjoy the view.", git_empty: "nothing logged yet · make your first commit with a pomodoro",
    // bit
    bit_focus: "Focus mode on. I'll watch the clock, you just focus.", bit_late_night: "It's late{name}… sleep is studying too. Zzz",
    bit_overdue: "Heads up{name}: {n} overdue task(s). Shall we start with one?", bit_class_soon: "{c} starts in {n} min.",
    bit_due_today: "{n} deadline(s) today. One pomodoro at a time", bit_goal: "Daily goal done! {n} pomodoros. You're a machine.",
    bit_gm: "Good morning", bit_ga: "Good afternoon", bit_ge: "Good evening", bit_count: "{n} pomodoro(s) today.", bit_go: "Shall we start a pomodoro?",
    // focus
    focus: "Focus", short_break: "Break", long_break: "Long break", m_focus: "Focus {n}", m_short: "Short {n}", m_long: "Long {n}",
    start: "Start", resume: "Resume", pause: "Pause", working_on: "Working on", no_task: "— No task —", today_stats: "Today: {p} pomodoros · {m} min", clock_screen: "Clock screen",
    lofi_play: "Bit's lofi", lofi_pause: "Pause lofi", rain: "Rain", radio: "Radio", vol: "Vol", lofi_note: "Bit composes lofi live, offline. \"Radio\" opens Lofi Girl (needs internet).",
    pomo_done: "Pomodoro complete! 🎉", pomo_done_b: "Take a break. {n} today.", break_done: "Break's over", break_done_b: "Back to focus!",
    // tasks
    tasks: "Tasks", overdue_n: "{n} overdue", by_week: "By week", by_subject: "By subject", done_f: "Done", nothing_today: "Nothing for today.", no_done: "No completed tasks yet.",
    this_week: "This week", next_week: "Next week", overdue: "Overdue", in_weeks: "In {n} weeks", no_date: "No date", n_tasks: "{n} task(s)", n_pending: "{n} pending", pts: "pts",
    no_subject: "No subject", open_canvas: "Open in Canvas", pomo_with: "Pomodoro with this task",
    // calendar
    calendar: "Calendar", day: "Day", three_days: "3 days", week: "Week", free_today: "Free today", free_slots: "Free time", busy: "Busy", study_block: "Study", personal: "Personal",
    new_block: "Block time", new_class: "Class", export_cal: "Export", no_free: "No free slots in this range.", due_marker: "Due", focus_done: "Focus",
    cal_hint: "Tap an empty slot to block time.",
    // habits
    habits: "Habits", new_habit: "Habit", habit_streak: "Streak: {n} days", habits_empty: "Create habits like \"Review 20 min\", \"Read\", \"Sleep 7 h\"…",
    pomos_week: "Pomodoros this week", summary: "Summary", of_focus: "of focus", tasks_done: "tasks done",
    // settings
    settings: "Settings", account: "Account & sync", synced_note: "Your data syncs across all your devices.", logout: "Sign out",
    login_note: "Sign in with the same account on all your devices to keep everything in sync. Anyone can create their own account; each person only sees their own data.",
    email: "Email", password: "Password (min. 8)", login: "Sign in", signup: "Create account",
    language: "Language", landscape: "landscape", scene: "Scene", scene_auto: "Automatic (by time of day)", scene_amanecer: "Dawn", scene_dia: "Day", scene_atardecer: "Sunset", scene_noche: "Night",
    effects: "Effects", petals: "Falling sakura petals", clock_mode: "Clock mode", clock_color: "With landscape (color)", clock_black: "Black (saves battery)", quotes_on: "Motivational quotes",
    fullscreen: "Full screen", lock_note: "To lock the phone to this app: Android → \"App pinning\"; iPhone → \"Guided Access\".",
    s_focus: "Focus (min)", s_short: "Short break", s_long: "Long break", s_every: "Long break every N", s_goal: "Daily pomodoro goal", s_name: "Your name (for Bit)",
    s_auto: "Start breaks automatically", s_sound: "Sound", reminders: "reminders", s_rc: "Before class (min)", s_rt: "Before deadline (min)",
    rem_note: "Reminders appear while the app is open (or in clock mode). For reminders when it's closed, use \"+ Google Calendar\" on each task and \"Export\" in Calendar.",
    allow_notif: "Allow notifications", data: "Data", export: "Export backup", import: "Import", day_range: "Calendar hours", day_from: "From", day_to: "To",
    // forms
    new_task: "new task", edit_task: "edit task", what: "What needs to be done", what_ph: "E.g. Calculus worksheet", subject: "Subject", due_date: "Due date", time: "Time",
    priority: "Priority", low: "Low", medium: "Medium", high: "High", notes: "Notes", delete: "Delete", cancel: "Cancel", save: "Save",
    edit_class: "edit class", new_class_t: "new class", class_ph: "E.g. Linear algebra", weekday: "Day", start_t: "Start", end_t: "End", room: "Room / link", teacher: "Teacher", color: "Color",
    new_block_t: "block time", edit_block: "edit block", block_title: "Title", block_ph: "E.g. Study calculus", type: "Type", date: "Date",
    edit_habit: "edit habit", new_habit_t: "new habit", habit: "Habit", habit_ph: "E.g. Review notes 20 min", icon: "Icon",
    // toasts
    t_need_title: "Write what needs to be done", t_task_saved: "Task saved", t_del_task: "Delete this task?", t_need_subject: "Write the subject", t_end_after: "End time must be after start",
    t_class_saved: "Class saved", t_del_class: "Delete this class?", t_add_classes: "Add classes first", t_need_habit: "Write the habit", t_del_habit: "Delete this habit?",
    t_block_saved: "Time blocked", t_del_block: "Delete this block?", t_need_block: "Write a title",
    t_cred: "Email and a password of at least 8 characters", t_signed_in: "Signed in! Syncing…", t_created: "Account created ✔", t_bad_login: "Wrong email or password", t_confirm_first: "Confirm your email first (check your inbox)",
    check_email: "Check your email", check_email_b: "We sent a confirmation link to <b>{e}</b>. Open it (even if the page it opens doesn't load, the account is confirmed), then come back and tap <b>Sign in</b>.", got_it: "Got it",
    t_logout: "Sign out on this device? Your data stays in the cloud.", t_synced: "Synced", t_notif_on: "Notifications enabled", t_notif_off: "Notifications not allowed", t_notif_na: "This browser doesn't support web notifications",
    t_saved: "Saved", t_imported: "{n} items imported", t_bad_file: "Invalid file", t_fs_install: "Install it as an app to use full screen", t_fs_ios: "On iPhone: install it with Share → Add to Home Screen", t_fs_na: "Full screen not available here",
    class_in: "Class in {n} min", due_soon: "Due soon: {t}", due_at: "Due at {t}", due_today_s: "Due today",
    // aod
    tap_exit: "tap to exit", aod_focus: "Focus", aod_break: "Break", aod_paused: "(paused)", aod_due: "Due: {t}",
    welcome: "Hi! I'm <b>Bit</b>, your study buddy.", welcome_b: "Here you have pomodoro, tasks with deadlines, a calendar with your free time, habits, lofi music and a <b>clock mode</b> to leave your phone on your desk.",
    welcome_c: "To sync across devices, create your account in Settings.", lets_go: "Let's go!",
    quotes: ["Small steps every day become big results.", "You don't need to feel ready. You need to start.", "Focus on the next 25 minutes. That's all.", "Progress, not perfection.",
      "The hard part is starting. You're already here.", "Discipline is choosing what you want most over what you want now.", "Every expert was once a beginner who didn't quit.",
      "One task at a time. One day at a time.", "Your future self is watching. Make them proud.", "Rest is part of the plan, not a break from it.", "Learn it today so tomorrow is easier.",
      "Consistency beats intensity.", "Done is better than perfect.", "You are building something. Keep going.", "Calm mind, clear code.", "A quiet hour of focus can change your week."]
  },
  es: {
    dg_add_part: "Participante", dg_add_msg: "Mensaje", dg_new_part: "Nuevo participante", dg_new_msg: "mensaje", dg_part: "Participante seleccionado", dg_msg: "Mensaje seleccionado", dg_kind: "Tipo", dg_kind_participant: "Caja", dg_kind_actor: "Persona", dg_msg_to: "Mensaje a…", dg_from: "De", dg_to: "Para", dg_arrow_kind: "Flecha", dg_arrow_call: "→ Llamada", dg_arrow_reply: "⇢ Respuesta", dg_arrow_async: "→ Asíncrono", dg_arrow_lost: "→ Perdido (×)", dg_up: "Antes", dg_down: "Después", dg_seq_hint: "Toca un participante o un mensaje para editarlo.", dg_msgs_locked: "Algunos mensajes están escritos de una forma que el editor visual no entiende; los mensajes solo se editan como código.", dg_code: "Código", dg_visual: "Visual", dg_add_ent: "Entidad", dg_add_rel: "Relación", dg_new_ent: "ENTIDAD", dg_new_rel: "tiene", dg_new_attr: "campo", dg_ent: "Entidad seleccionada", dg_ent_name: "Nombre de la entidad", dg_rel_to: "Relacionar con…", dg_attrs: "Atributos", dg_attr_type: "Tipo", dg_attr_name: "Nombre", dg_attr_key: "Clave", dg_attr_add: "Atributo", dg_attrs_locked: "Los atributos de esta entidad están escritos de una forma que el editor visual no entiende; edítalos como código.", dg_rel: "Relación seleccionada", dg_card_from: "Cardinalidad al inicio", dg_card_to: "Cardinalidad al final", dg_card_one: "Exactamente uno (1)", dg_card_zeroOne: "Cero o uno (0..1)", dg_card_many: "Uno o más (1..*)", dg_card_zeroMany: "Cero o más (0..*)", dg_line: "Línea", dg_line_solid: "Identificadora (continua)", dg_line_dashed: "No identificadora (punteada)", dg_rel_label: "Nombre de la relación", dg_rels_locked: "Algunas relaciones están escritas de una forma que el editor visual no entiende; las relaciones solo se editan como código.", dg_er_hint: "Toca una entidad o una relación para editarla.", dg_add_cls: "Clase", dg_new_cls: "NuevaClase", dg_cls: "Clase seleccionada", dg_cls_name: "Nombre de la clase", dg_cls_hint: "Toca una clase o una relación para editarla.", dg_members: "Atributos y métodos", dg_member: "Miembro", dg_member_ph: "+String nombre o +guardar() bool", dg_member_add: "Miembro", dg_new_member: "+String campo", dg_member_tip: "Los métodos llevan (). Visibilidad: + pública, - privada, # protegida.", dg_members_locked: "Esta clase también está escrita de una forma que el editor visual no entiende; edita sus miembros como código.", dg_ck_inherit: "Herencia", dg_ck_compose: "Composición", dg_ck_aggregate: "Agregación", dg_ck_assoc: "Asociación", dg_ck_link: "Enlace", dg_ck_depend: "Dependencia", dg_ck_realize: "Realización", dg_ck_dashed: "Enlace punteado", dg_only_flow: "Por ahora la edición visual funciona con diagramas de flujo, de secuencia, ER y de clases", dg_add: "Caja", dg_new_box: "Nuevo paso", dg_hint: "Toca una caja o una flecha para editarla.", dg_box: "Caja seleccionada", dg_arrow: "Flecha seleccionada", dg_text: "Texto", dg_arrow_text: "Texto de la flecha (opcional)", dg_shape: "Forma", dg_next: "Siguiente paso", dg_connect: "Conectar con…", dg_dir: "Dirección", dg_dir_td: "↓ De arriba abajo", dg_dir_lr: "→ De izquierda a derecha", dg_code_only: "{n} líneas quedan como código (grupos, estilos…)", dg_shape_rect: "Caja", dg_shape_round: "Redondeada", dg_shape_stadium: "Píldora", dg_shape_diamond: "Decisión", dg_shape_circle: "Círculo", dg_shape_subroutine: "Subrutina", dg_shape_cylinder: "Base de datos", dg_shape_hexagon: "Hexágono", dg_shape_flag: "Bandera",
    locale: "es-CO",
    tools: "Herramientas", brand_head: "Estudia con foco. Nunca más olvides una entrega.", brand_tag: "Pomodoro, tareas, calendario y hábitos en un solo lugar, sincronizado entre tu celular y tu computador.", feat_1: "Temporizador de foco con música lofi", feat_2: "Calendario que muestra tu tiempo libre", feat_3: "Tareas organizadas por semana", auth_in_t: "Bienvenido de nuevo", auth_in_s: "Inicia sesión para entrar a tu espacio de estudio.", auth_up_t: "Crea tu cuenta", auth_up_s: "Es gratis y tus datos son solo tuyos.", your_name: "Tu nombre", email_ph: "tu@correo.com", show: "Mostrar", hide: "Ocultar", forgot: "¿Olvidaste tu contraseña?", reset_sent: "Revisa tu correo: te enviamos un enlace para cambiar la contraseña.", need_email: "Escribe primero tu correo.", or: "o", offline: "Continuar sin cuenta", offline_note: "Sin cuenta, tus datos se quedan solo en este dispositivo.", back_login: "Volver a iniciar sesión", new_pw_t: "Crea una contraseña nueva", pw_changed: "Contraseña actualizada", confirmed: "Correo confirmado. ¡Bienvenido!", kpi_focus: "Foco hoy", kpi_min: "Minutos de foco", kpi_streak: "Racha de estudio", kpi_week: "Entregas esta semana", of_goal: "Meta diaria: {n}", week_total: "Esta semana: {t}", days_n: "{n} días", day_1: "1 día", close: "Cerrar", radio_video: "Ver video", radio_small: "Ocultar video", bit_new: "Nuevo chat", fu_quiz: "Hazme un quiz", fu_quiz_t: "Hazme un quiz de 5 preguntas sobre esto, una pregunta a la vez.", fu_cards: "Flashcards", fu_cards_t: "Convierte esto en flashcards (Q:/A:) y guárdalas como nota.", fu_diagram: "Diagrama", fu_diagram_t: "Haz un diagrama que explique esto y guárdalo.", fu_simple: "Más simple", fu_simple_t: "Explícalo otra vez más simple, con un ejemplo.", hero_today: "Progreso de hoy", hero_great: "Increíble", hero_good: "Bien", hero_going: "Vas en camino", hero_start: "Empecemos", hero_pomos: "{a}/{b} pomodoros", hero_tasks: "{a}/{b} tareas", hero_habits: "{a}/{b} hábitos", hero_ask: "Pregúntale a Bit", hero_ask_d: "Planea tu día, resume un PDF u organiza tus tareas.", hero_ask_btn: "Preguntar", side_open: "Expandir menú", side_close: "Contraer menú", set_n_account: "Cuenta", set_n_data: "Datos y copia", set_g_personal: "Personal", set_g_study: "Estudio", set_g_general: "General", set_d_account: "Tu cuenta y la sincronización entre dispositivos.", set_d_appearance: "Idioma, tema, fondo y colores.", set_d_profile: "Tu nombre y cómo usas Estudio.", set_d_focus: "Duración de los pomodoros y metas.", set_d_calendar: "Horas que muestra tu calendario.", set_d_clock: "El reloj de pantalla completa para tu escritorio.", set_d_notif: "Recordatorios de clases y entregas.", set_d_data: "Haz copia o mueve tus datos.", cmd_new_task: "Nueva tarea", cmd_ph: "Busca tareas, notas, proyectos o escribe un comando", cmd_f_all: "Todo", cmd_f_tasks: "Tareas", cmd_f_files: "Archivos", cmd_f_projects: "Proyectos", cmd_f_calendar: "Calendario", cmd_g_act: "Acciones", cmd_g_tasks: "Tareas", cmd_g_files: "Archivos", cmd_g_projects: "Proyectos", cmd_g_calendar: "Próximos", cmd_action: "Acción", cmd_diagram: "Diagrama", cmd_folder: "Carpeta", cmd_ask_bit: "Preguntarle a Bit", cmd_none: "No se encontró nada", cmd_none_d: "Tu búsqueda no coincide con nada. Prueba otras palabras o crea una nota con ella.", cmd_clear: "Limpiar búsqueda", cmd_k_close: "cerrar", cmd_k_nav: "moverse", cmd_k_open: "abrir", cmd_k_filter: "filtrar", search: "Buscar", new_event: "Nuevo evento", notebook: "Cuaderno", nc_notebook: "Escribe a mano con lápiz o dedo en hojas de rayas, cuadrícula o puntos.", ink_pen: "Lápiz", ink_hl: "Resaltador", ink_eraser: "Borrador", ink_paper: "Papel", paper_lined: "Rayas", paper_grid: "Cuadrícula", paper_dots: "Puntos", paper_blank: "Blanco", undo: "Deshacer", redo: "Rehacer", ink_addpage: "Añadir página", ink_delpage: "Borrar página", ink_delpage_q: "¿Borrar esta página?", bit_folder: "Carpeta lista", bit_diagram: "Diagrama creado", tree_toggle: "Mostrar/ocultar carpetas", full_screen: "Pantalla completa (Esc para salir)", dl_md: "Descargar .md", dl_pdf: "Guardar como PDF", dl_popup: "Permite las ventanas emergentes para exportar el PDF.", bit_free: "IA gratis · Groq", bg_dusk: "Crepúsculo", bg_candy: "Pastel", bg_mint: "Menta", bg_nebula: "Nebulosa", bg_dots: "Puntos", bg_paper: "Cuaderno", fc_tap: "Toca para ver la respuesta", bit_do_study: "Resumen para estudiar", bit_do_study_t: "Hazme una nota de estudio con esto: resumen, conceptos clave, flashcards y autoevaluación.", bit_do_cards: "Flashcards", bit_do_cards_t: "Hazme flashcards de esto para repasar.", bit_do_tasks: "Sacar tareas y fechas", bit_do_tasks_t: "Lee esto y pon las entregas, fechas y reuniones en mi app.", nav_notes: "Archivos", sub_notes: "Carpetas con notas, pizarras y diagramas.", nc_title: "Crear", nc_new: "Nuevo", nc_note: "Texto en Markdown: apuntes, documentación, resúmenes.", nc_board: "Dibujo libre con Excalidraw.", diagrams: "Diagramas", docs: "Documentos", dg_er: "Base de datos (ER)", dgd_er: "Tablas, llaves y relaciones.", dg_klass: "Clases UML", dgd_klass: "Clases, atributos y herencia.", dg_usecase: "Casos de uso", dgd_usecase: "Actores y lo que hacen en el sistema.", dg_sequence: "Secuencia", dgd_sequence: "Mensajes entre componentes en el tiempo.", dg_flow: "Diagrama de flujo", dgd_flow: "Pasos, decisiones y ciclos.", dg_state: "Máquina de estados", dgd_state: "Estados y transiciones.", dg_arch: "Arquitectura", dgd_arch: "Servicios, clientes y bases de datos.", dg_gantt: "Gantt", dgd_gantt: "Cronograma del proyecto.", diagram_err: "Error de sintaxis:", syntax: "Sintaxis", loading: "Cargando…", cancel: "Cancelar", mode: "Modo", mode_d: "Adapta menús, inicio y plantillas a cómo trabajas.", mode_student: "Estudiante", mode_student_d: "Clases, entregas, hábitos y sesiones de estudio.", mode_engineer: "Ingeniero", mode_engineer_d: "Proyectos primero, diagramas (UML, ER, arquitectura) y tableros.", mode_set: "Modo {m} activado", area: "Área / repo", lib_empty: "Vacío. Crea una carpeta y dentro notas, pizarras o diagramas.", bit_talk: "Chatear", bit_task: "Tarea agregada", bit_done: "Tarea hecha", bit_updated: "Tarea actualizada", bit_event: "Bloque en calendario", bit_project: "Proyecto creado", bit_note: "Nota guardada", bit_need_acct: "Inicia sesión para hablar con Bit: la IA necesita tu cuenta.", bit_offline: "Estás sin conexión.", bit_doc_default: "Organiza este documento en la app.", bit_hi: "¡Hola{n}! Soy Bit.", bit_intro: "Cuéntame qué tienes que hacer, pega tu programa del curso o adjunta un PDF, y lo pongo en tus tareas, calendario, proyectos y notas.", bit_s1: "¿Qué tengo pendiente esta semana?", bit_s2: "Mañana a las 3 pm tengo reunión de grupo del proyecto de Bases de datos", bit_s3: "Planea mis sesiones de estudio para el próximo examen", bit_s4: "Crea un proyecto para mi proyecto final de software con sus pasos", bit_ph: "Escríbele a Bit…", bit_clear: "Nuevo chat", bit_clear_q: "¿Empezar un chat nuevo? Esta conversación se borra de este dispositivo.", bit_note_ask: "Lee esta nota y organiza lo que dice: tareas, fechas y lo que deba recordar.", bit_reading: "Leyendo archivo…", bit_no_text: "No pude leer texto de ese archivo.", bit_refusal: "Con eso no puedo ayudarte. Prueba a pedirlo de otra forma.", bit_err: "Bit no pudo responder ahora. Intenta de nuevo en un momento.", bit_err_key: "Bit aún no está conectado a una IA. Opción gratis y sin tarjeta: crea una clave en console.groq.com y agrégala como GROQ_API_KEY en Supabase → Edge Functions → Secrets.", bit_cut: "El plan gratis lee unas 6 primeras páginas del archivo; divide los PDF largos.", bit_err_badkey: "La clave de IA guardada en Supabase no es válida. Revisa {p}.", bit_err_rate: "Demasiados mensajes seguidos. Espera unos segundos.", bit_err_auth: "Tu sesión expiró. Inicia sesión de nuevo.", bit_err_long: "Es demasiado largo para un mensaje. Prueba con un archivo más pequeño.", bit_err_deploy: "La función de Bit en el servidor aún no está instalada.", ai_model: "Modelo de IA", ai_model_d: "Groq es gratis y sin tarjeta (con límite diario); Gemini y Claude Haiku necesitan su propia clave.", background: "Fondo", background_d: "Elige el ambiente de tu espacio.", accent: "Color de acento", accent_d: "Botones, resaltados y el temporizador.", bg_plain: "Liso", bg_aurora: "Aurora", bg_sunset: "Atardecer", bg_ocean: "Océano", bg_forest: "Bosque", bg_grid: "Plano técnico", bg_landscape: "Paisaje", new_folder: "Nueva carpeta", edit_folder: "Carpeta", folder_ph: "ej. Semestre 5 / Bases de datos", inside: "Dentro de", root: "Todos los archivos", subfolder: "Subcarpeta", t_del_folder: "¿Borrar esta carpeta? Sus notas y pizarras pasan a la carpeta de arriba.", note: "Nota", move_to: "Mover a carpeta", mode_edit: "Escribir", mode_split: "Dividir", mode_preview: "Leer", nav_projects: "Proyectos", nav_board: "Pizarra", nav_more: "Más", projects: "Proyectos", sub_projects: "Tableros para pasar el trabajo de pendiente a hecho.", new_project: "Nuevo proyecto", edit_project: "Editar proyecto", no_projects: "Aún no tienes proyectos. Crea uno para organizar tareas, notas y pizarras juntas.", project: "Proyecto", status: "Estado", st_todo: "Pendiente", st_doing: "En curso", st_done: "Hecho", drop_here: "Suelta tareas aquí", x_of_y: "{a} de {b} hechas", name: "Nombre", description: "Descripción", project_ph: "ej. Proyecto final de Base de datos", t_del_project: "¿Borrar este proyecto? Sus tareas siguen en Tareas.", no_project: "Sin proyecto", search_notes: "Buscar notas", untitled: "Sin título", empty_note: "Nota vacía", no_notes: "Aún no hay notas. Escribe la primera.", no_results: "Sin resultados.", pick_note: "Elige una nota o crea una nueva.", new_note: "Nueva nota", note_ph: "Empieza a escribir…  # título, - lista, - [ ] pendiente, **negrita**", pin: "Fijar", preview: "Vista previa", delete: "Borrar", saved: "Guardado", just_now: "ahora", min_ago: "hace {n} min", h_ago: "hace {n} h", t_del_note: "¿Borrar esta nota?", sub_board: "Dibuja diagramas, mapas mentales y bocetos.", new_board: "Nueva pizarra", no_boards: "Aún no hay pizarras. Crea una para dibujar y estudiar de forma visual.", n_shapes: "{n} formas", t_del_board: "¿Borrar esta pizarra?", meeting: "Reunión", meet_link: "Enlace de la reunión (opcional)", join: "Unirse", live: "en vivo", bit_tracks: "Lofi de Bit", live_radio: "Radio en vivo", all_music: "Toda la música", radio_stop: "Detener radio", auth_prev: "Ahora · listo para un pomodoro de 25 min", guest_short: "Invitado", streak_d: "Días seguidos con al menos un pomodoro", overdue_x: "{n} vencidas", all_clear: "Nada vencido", schedule_today: "Agenda de hoy", sched_empty: "Hoy no tienes clases ni bloques. Planea tu tiempo en el calendario.", free_time: "Tiempo libre", due_label: "Entrega", open_focus: "Abrir foco", assistant: "Bit · tu asistente", habits_today: "Hábitos de hoy", activity: "Actividad de hoy", act_empty: "Aún nada. Termina un pomodoro para registrar tu primera sesión.", act_pomo: "Pomodoro · {s}", act_done: "Completada · {t}", act_habit: "Hábito · {t}", general: "General", sub_tasks: "{n} pendientes · {l} vencidas", sub_cal: "Planea tu semana y mira cuándo estás libre.", sub_habits: "Las pequeñas victorias diarias suman.", sub_settings: "Cuenta, apariencia y preferencias.", sub_focus: "Una tarea a la vez.", appearance: "Apariencia", theme: "Tema", theme_system: "Sistema", theme_light: "Claro", theme_dark: "Oscuro", lang_d: "Idioma de toda la app.", theme_d: "Igual a tu dispositivo o elige uno.", guest_t: "Estás usando Estudio sin cuenta", guest_d: "Inicia sesión para sincronizar tus datos entre dispositivos.", sign_in_btn: "Iniciar sesión o crear cuenta", focus_set: "Temporizador de foco", profile: "Perfil", name_d: "¿Cómo quieres que te llame Bit?", clock_set: "Modo reloj", clock_d: "Reloj a pantalla completa que se queda encendido mientras estudias.", notif: "Notificaciones", data_d: "Descarga una copia o importa tareas.", fs_d: "Oculta las barras del navegador.", music: "Música", sync_now: "Sincronizar", edit: "Editar", n_due: "{n} entregas",
    nav_home: "Inicio", nav_focus: "Foco", nav_tasks: "Tareas", nav_cal: "Calendario", nav_habits: "Hábitos", nav_settings: "Ajustes",
    clock_btn: "Reloj", today: "Hoy", tomorrow: "Mañana", yesterday: "Ayer", morning: "Mañana", afternoon: "Tarde", night: "Noche",
    phase_amanecer: "amanecer", phase_dia: "día", phase_atardecer: "atardecer", phase_noche: "noche",
    now_label: "Ahora", until: "hasta", next_class: "Próximo", in_time: "en {t}", no_classes: "Nada programado",
    pomodoros: "pomodoros", min_focus: "min foco", streak: "racha", habits_n: "Hábitos: {a}/{b}",
    tile_pomo: "Pomodoro", tile_pomo_run: "{t} corriendo", tile_pomo_start: "Empezar foco", tile_clock: "Modo reloj", tile_clock_sub: "Siempre encendido",
    tile_task: "Nueva tarea", tile_task_sub: "Con fecha de entrega", tile_habits: "Hábitos", tile_habits_sub: "{a} de {b} hoy",
    upcoming: "Próximas entregas", see_all: "Ver todas", nothing_pending: "Nada pendiente. Disfruta el paisaje.", git_empty: "nada en el registro todavía · haz tu primer commit con un pomodoro",
    bit_focus: "Modo foco activado. Yo vigilo el tiempo, tú concéntrate.", bit_late_night: "Ya es tarde{name}… dormir también es estudiar. Zzz",
    bit_overdue: "Ojo{name}: tienes {n} tarea(s) atrasada(s). ¿Empezamos por una?", bit_class_soon: "{c} empieza en {n} min.",
    bit_due_today: "Hoy tienes {n} entrega(s). Un pomodoro a la vez", bit_goal: "¡Meta del día cumplida! {n} pomodoros. Eres una máquina.",
    bit_gm: "¡Buenos días", bit_ga: "¡Buenas tardes", bit_ge: "¡Buenas noches", bit_count: "Llevas {n} pomodoro(s) hoy.", bit_go: "¿Arrancamos un pomodoro?",
    focus: "Foco", short_break: "Descanso", long_break: "Descanso largo", m_focus: "Foco {n}", m_short: "Corto {n}", m_long: "Largo {n}",
    start: "Empezar", resume: "Seguir", pause: "Pausa", working_on: "Trabajando en", no_task: "— Sin tarea —", today_stats: "Hoy: {p} pomodoros · {m} min", clock_screen: "Pantalla reloj",
    lofi_play: "Lofi de Bit", lofi_pause: "Pausar lofi", rain: "Lluvia", radio: "Radio", vol: "Vol", lofi_note: "Bit compone lofi en vivo, sin internet. \"Radio\" abre Lofi Girl (necesita internet).",
    pomo_done: "¡Pomodoro completado! 🎉", pomo_done_b: "Toma un descanso. Llevas {n} hoy.", break_done: "Descanso terminado", break_done_b: "¡A enfocarse otra vez!",
    tasks: "Tareas", overdue_n: "{n} atrasadas", by_week: "Por semana", by_subject: "Por materia", done_f: "Hechas", nothing_today: "Nada para hoy.", no_done: "Aún no completas tareas.",
    this_week: "Esta semana", next_week: "Próxima semana", overdue: "Atrasadas", in_weeks: "En {n} semanas", no_date: "Sin fecha", n_tasks: "{n} tarea(s)", n_pending: "{n} pendiente(s)", pts: "pts",
    no_subject: "Sin materia", open_canvas: "Abrir en Canvas", pomo_with: "Pomodoro con esta tarea",
    calendar: "Calendario", day: "Día", three_days: "3 días", week: "Semana", free_today: "Libre hoy", free_slots: "Tiempo libre", busy: "Ocupado", study_block: "Estudio", personal: "Personal",
    new_block: "Bloquear tiempo", new_class: "Clase", export_cal: "Exportar", no_free: "Sin huecos libres en este rango.", due_marker: "Entrega", focus_done: "Foco",
    cal_hint: "Toca un hueco vacío para bloquear tiempo.",
    habits: "Hábitos", new_habit: "Hábito", habit_streak: "Racha: {n} días", habits_empty: "Crea hábitos como \"Repasar 20 min\", \"Leer\", \"Dormir 7 h\"…",
    pomos_week: "Pomodoros esta semana", summary: "Resumen", of_focus: "de foco", tasks_done: "tareas hechas",
    settings: "Ajustes", account: "Cuenta y sincronización", synced_note: "Tus datos se sincronizan entre todos tus dispositivos.", logout: "Salir",
    login_note: "Inicia sesión con la misma cuenta en todos tus dispositivos para tener todo sincronizado. Cualquiera puede crear su cuenta; cada persona solo ve sus propios datos.",
    email: "Correo", password: "Contraseña (mín. 8)", login: "Entrar", signup: "Crear cuenta",
    language: "Idioma", landscape: "paisaje", scene: "Escena", scene_auto: "Automática (según la hora)", scene_amanecer: "Amanecer", scene_dia: "Día", scene_atardecer: "Atardecer", scene_noche: "Noche",
    effects: "Efectos", petals: "Pétalos de sakura cayendo", clock_mode: "Modo reloj", clock_color: "Con paisaje (a color)", clock_black: "Negro (ahorra batería)", quotes_on: "Frases motivacionales",
    fullscreen: "Pantalla completa", lock_note: "Para bloquear el teléfono en esta app: Android → \"Fijar app\"; iPhone → \"Acceso guiado\".",
    s_focus: "Foco (min)", s_short: "Descanso corto", s_long: "Descanso largo", s_every: "Largo cada N pomodoros", s_goal: "Meta diaria de pomodoros", s_name: "Tu nombre (para Bit)",
    s_auto: "Iniciar descanso automático", s_sound: "Sonido", reminders: "recordatorios", s_rc: "Aviso antes de clase (min)", s_rt: "Aviso antes de entrega (min)",
    rem_note: "Los avisos salen mientras la app está abierta (o en modo reloj). Para avisos con la app cerrada, usa \"+ Google Calendar\" en cada tarea y \"Exportar\" en Calendario.",
    allow_notif: "Permitir notificaciones", data: "Datos", export: "Exportar copia", import: "Importar", day_range: "Horas del calendario", day_from: "Desde", day_to: "Hasta",
    new_task: "nueva tarea", edit_task: "editar tarea", what: "Qué hay que hacer", what_ph: "Ej: Taller de cálculo", subject: "Materia", due_date: "Fecha de entrega", time: "Hora",
    priority: "Prioridad", low: "Baja", medium: "Media", high: "Alta", notes: "Notas", delete: "Borrar", cancel: "Cancelar", save: "Guardar",
    edit_class: "editar clase", new_class_t: "nueva clase", class_ph: "Ej: Álgebra lineal", weekday: "Día", start_t: "Inicio", end_t: "Fin", room: "Salón / enlace", teacher: "Profesor", color: "Color",
    new_block_t: "bloquear tiempo", edit_block: "editar bloque", block_title: "Título", block_ph: "Ej: Estudiar cálculo", type: "Tipo", date: "Fecha",
    edit_habit: "editar hábito", new_habit_t: "nuevo hábito", habit: "Hábito", habit_ph: "Ej: Repasar apuntes 20 min", icon: "Ícono",
    t_need_title: "Escribe qué hay que hacer", t_task_saved: "Tarea guardada", t_del_task: "¿Borrar esta tarea?", t_need_subject: "Escribe la materia", t_end_after: "La hora de fin debe ser después del inicio",
    t_class_saved: "Clase guardada", t_del_class: "¿Borrar esta clase?", t_add_classes: "Primero añade clases", t_need_habit: "Escribe el hábito", t_del_habit: "¿Borrar este hábito?",
    t_block_saved: "Tiempo bloqueado", t_del_block: "¿Borrar este bloque?", t_need_block: "Escribe un título",
    t_cred: "Correo y contraseña de al menos 8 caracteres", t_signed_in: "¡Sesión iniciada! Sincronizando…", t_created: "Cuenta creada ✔", t_bad_login: "Correo o contraseña incorrectos", t_confirm_first: "Confirma tu correo primero (revisa tu bandeja)",
    check_email: "Revisa tu correo", check_email_b: "Te enviamos un enlace de confirmación a <b>{e}</b>. Ábrelo (aunque la página que abre no cargue, la cuenta queda confirmada) y luego vuelve aquí y toca <b>Entrar</b>.", got_it: "Entendido",
    t_logout: "¿Cerrar sesión en este dispositivo? Tus datos quedan guardados en la nube.", t_synced: "Sincronizado", t_notif_on: "Notificaciones activadas", t_notif_off: "No se permitieron notificaciones", t_notif_na: "Este navegador no permite notificaciones web",
    t_saved: "Guardado", t_imported: "{n} elementos importados", t_bad_file: "Archivo no válido", t_fs_install: "Instálala como app para verla a pantalla completa", t_fs_ios: "En iPhone: instálala con Compartir → Agregar a inicio", t_fs_na: "Pantalla completa no disponible aquí",
    class_in: "Clase en {n} min", due_soon: "Entrega pronto: {t}", due_at: "Vence a las {t}", due_today_s: "Vence hoy",
    tap_exit: "toca para salir", aod_focus: "Foco", aod_break: "Descanso", aod_paused: "(pausa)", aod_due: "Entrega: {t}",
    welcome: "¡Hola! Soy <b>Bit</b>, tu compañero de estudio.", welcome_b: "Aquí tienes pomodoro, tareas con fechas de entrega, un calendario con tu tiempo libre, hábitos, música lofi y un <b>modo reloj</b> para dejar el teléfono en el escritorio.",
    welcome_c: "Para sincronizar entre tus dispositivos, crea tu cuenta en Ajustes.", lets_go: "¡Vamos!",
    quotes: ["Pasos pequeños cada día se vuelven grandes resultados.", "No necesitas sentirte listo. Necesitas empezar.", "Enfócate en los próximos 25 minutos. Nada más.", "Progreso, no perfección.",
      "Lo difícil es empezar. Ya estás aquí.", "Disciplina es elegir lo que más quieres sobre lo que quieres ahora.", "Todo experto fue un principiante que no se rindió.",
      "Una tarea a la vez. Un día a la vez.", "Tu yo del futuro te está mirando. Hazlo sentir orgulloso.", "Descansar es parte del plan, no una pausa del plan.", "Apréndelo hoy para que mañana sea más fácil.",
      "La constancia le gana a la intensidad.", "Hecho es mejor que perfecto.", "Estás construyendo algo. Sigue.", "Mente en calma, código claro.", "Una hora tranquila de foco puede cambiar tu semana."]
  },
  pt: {
    dg_add_part: "Participante", dg_add_msg: "Mensagem", dg_new_part: "Novo participante", dg_new_msg: "mensagem", dg_part: "Participante selecionado", dg_msg: "Mensagem selecionada", dg_kind: "Tipo", dg_kind_participant: "Caixa", dg_kind_actor: "Pessoa", dg_msg_to: "Mensagem para…", dg_from: "De", dg_to: "Para", dg_arrow_kind: "Seta", dg_arrow_call: "→ Chamada", dg_arrow_reply: "⇢ Resposta", dg_arrow_async: "→ Assíncrona", dg_arrow_lost: "→ Perdida (×)", dg_up: "Antes", dg_down: "Depois", dg_seq_hint: "Toque num participante ou numa mensagem para editá-lo.", dg_msgs_locked: "Algumas mensagens estão escritas de um jeito que o editor visual não entende; as mensagens só se editam como código.", dg_code: "Código", dg_visual: "Visual", dg_add_ent: "Entidade", dg_add_rel: "Relacionamento", dg_new_ent: "ENTIDADE", dg_new_rel: "tem", dg_new_attr: "campo", dg_ent: "Entidade selecionada", dg_ent_name: "Nome da entidade", dg_rel_to: "Relacionar com…", dg_attrs: "Atributos", dg_attr_type: "Tipo", dg_attr_name: "Nome", dg_attr_key: "Chave", dg_attr_add: "Atributo", dg_attrs_locked: "Os atributos desta entidade estão escritos de um jeito que o editor visual não entende; edite-os como código.", dg_rel: "Relacionamento selecionado", dg_card_from: "Cardinalidade no início", dg_card_to: "Cardinalidade no fim", dg_card_one: "Exatamente um (1)", dg_card_zeroOne: "Zero ou um (0..1)", dg_card_many: "Um ou mais (1..*)", dg_card_zeroMany: "Zero ou mais (0..*)", dg_line: "Linha", dg_line_solid: "Identificador (contínua)", dg_line_dashed: "Não identificador (tracejada)", dg_rel_label: "Nome do relacionamento", dg_rels_locked: "Alguns relacionamentos estão escritos de um jeito que o editor visual não entende; os relacionamentos só se editam como código.", dg_er_hint: "Toque numa entidade ou num relacionamento para editá-lo.", dg_add_cls: "Classe", dg_new_cls: "NovaClasse", dg_cls: "Classe selecionada", dg_cls_name: "Nome da classe", dg_cls_hint: "Toque numa classe ou numa relação para editá-la.", dg_members: "Atributos e métodos", dg_member: "Membro", dg_member_ph: "+String nome ou +salvar() bool", dg_member_add: "Membro", dg_new_member: "+String campo", dg_member_tip: "Métodos têm (). Visibilidade: + pública, - privada, # protegida.", dg_members_locked: "Esta classe também está escrita de um jeito que o editor visual não entende; edite seus membros como código.", dg_ck_inherit: "Herança", dg_ck_compose: "Composição", dg_ck_aggregate: "Agregação", dg_ck_assoc: "Associação", dg_ck_link: "Ligação", dg_ck_depend: "Dependência", dg_ck_realize: "Realização", dg_ck_dashed: "Ligação tracejada", dg_only_flow: "Por enquanto a edição visual funciona com fluxogramas, diagramas de sequência, ER e de classes", dg_add: "Caixa", dg_new_box: "Novo passo", dg_hint: "Toque numa caixa ou numa seta para editá-la.", dg_box: "Caixa selecionada", dg_arrow: "Seta selecionada", dg_text: "Texto", dg_arrow_text: "Texto da seta (opcional)", dg_shape: "Forma", dg_next: "Próximo passo", dg_connect: "Ligar a…", dg_dir: "Direção", dg_dir_td: "↓ De cima para baixo", dg_dir_lr: "→ Da esquerda para a direita", dg_code_only: "{n} linhas ficam como código (grupos, estilos…)", dg_shape_rect: "Caixa", dg_shape_round: "Arredondada", dg_shape_stadium: "Pílula", dg_shape_diamond: "Decisão", dg_shape_circle: "Círculo", dg_shape_subroutine: "Sub-rotina", dg_shape_cylinder: "Banco de dados", dg_shape_hexagon: "Hexágono", dg_shape_flag: "Bandeira",
    locale: "pt-BR",
    tools: "Ferramentas", brand_head: "Estude com foco. Nunca mais perca um prazo.", brand_tag: "Pomodoro, tarefas, agenda e hábitos em um só lugar, sincronizado entre celular e computador.", feat_1: "Timer de foco com música lofi", feat_2: "Agenda que mostra seu tempo livre", feat_3: "Tarefas organizadas por semana", auth_in_t: "Bem-vindo de volta", auth_in_s: "Entre para acessar seu espaço de estudo.", auth_up_t: "Crie sua conta", auth_up_s: "É grátis e seus dados são só seus.", your_name: "Seu nome", email_ph: "voce@email.com", show: "Mostrar", hide: "Ocultar", forgot: "Esqueceu a senha?", reset_sent: "Verifique seu e-mail: enviamos um link para redefinir a senha.", need_email: "Digite seu e-mail primeiro.", or: "ou", offline: "Continuar sem conta", offline_note: "Sem conta, seus dados ficam só neste dispositivo.", back_login: "Voltar ao login", new_pw_t: "Defina uma nova senha", pw_changed: "Senha atualizada", confirmed: "E-mail confirmado. Bem-vindo!", kpi_focus: "Foco hoje", kpi_min: "Minutos de foco", kpi_streak: "Sequência de estudo", kpi_week: "Prazos esta semana", of_goal: "Meta diária: {n}", week_total: "Esta semana: {t}", days_n: "{n} dias", day_1: "1 dia", close: "Fechar", radio_video: "Ver vídeo", radio_small: "Ocultar vídeo", bit_new: "Nova conversa", fu_quiz: "Faça um quiz", fu_quiz_t: "Faça um quiz de 5 perguntas sobre isso, uma pergunta por vez.", fu_cards: "Flashcards", fu_cards_t: "Transforme isso em flashcards (Q:/A:) e salve como nota.", fu_diagram: "Diagrama", fu_diagram_t: "Faça um diagrama que explique isso e salve.", fu_simple: "Mais simples", fu_simple_t: "Explique de novo mais simples, com um exemplo.", hero_today: "Progresso de hoje", hero_great: "Incrível", hero_good: "Bom", hero_going: "No caminho", hero_start: "Vamos começar", hero_pomos: "{a}/{b} pomodoros", hero_tasks: "{a}/{b} tarefas", hero_habits: "{a}/{b} hábitos", hero_ask: "Pergunte ao Bit", hero_ask_d: "Planeje seu dia, resuma um PDF ou organize suas tarefas.", hero_ask_btn: "Perguntar", side_open: "Expandir menu", side_close: "Recolher menu", set_n_account: "Conta", set_n_data: "Dados e backup", set_g_personal: "Pessoal", set_g_study: "Estudo", set_g_general: "Geral", set_d_account: "Sua conta e a sincronização entre dispositivos.", set_d_appearance: "Idioma, tema, fundo e cores.", set_d_profile: "Seu nome e como você usa o Estudio.", set_d_focus: "Duração dos pomodoros e metas.", set_d_calendar: "Horas mostradas na agenda.", set_d_clock: "O relógio de tela cheia para sua mesa.", set_d_notif: "Lembretes de aulas e prazos.", set_d_data: "Faça backup ou mova seus dados.", cmd_new_task: "Nova tarefa", cmd_ph: "Busque tarefas, notas, projetos ou digite um comando", cmd_f_all: "Tudo", cmd_f_tasks: "Tarefas", cmd_f_files: "Arquivos", cmd_f_projects: "Projetos", cmd_f_calendar: "Agenda", cmd_g_act: "Ações", cmd_g_tasks: "Tarefas", cmd_g_files: "Arquivos", cmd_g_projects: "Projetos", cmd_g_calendar: "Próximos", cmd_action: "Ação", cmd_diagram: "Diagrama", cmd_folder: "Pasta", cmd_ask_bit: "Perguntar ao Bit", cmd_none: "Nada encontrado", cmd_none_d: "Sua busca não encontrou nada. Tente outras palavras ou crie uma nota com ela.", cmd_clear: "Limpar busca", cmd_k_close: "fechar", cmd_k_nav: "navegar", cmd_k_open: "abrir", cmd_k_filter: "filtrar", search: "Buscar", new_event: "Novo evento", notebook: "Caderno", nc_notebook: "Escreva à mão com caneta ou dedo em folhas pautadas, quadriculadas ou pontilhadas.", ink_pen: "Caneta", ink_hl: "Marca-texto", ink_eraser: "Borracha", ink_paper: "Papel", paper_lined: "Pautado", paper_grid: "Quadriculado", paper_dots: "Pontos", paper_blank: "Branco", undo: "Desfazer", redo: "Refazer", ink_addpage: "Adicionar página", ink_delpage: "Apagar página", ink_delpage_q: "Apagar esta página?", bit_folder: "Pasta pronta", bit_diagram: "Diagrama criado", tree_toggle: "Mostrar/ocultar pastas", full_screen: "Tela cheia (Esc para sair)", dl_md: "Baixar .md", dl_pdf: "Salvar como PDF", dl_popup: "Permita pop-ups para exportar o PDF.", bit_free: "IA grátis · Groq", bg_dusk: "Crepúsculo", bg_candy: "Pastel", bg_mint: "Menta", bg_nebula: "Nebulosa", bg_dots: "Pontos", bg_paper: "Caderno", fc_tap: "Toque para ver a resposta", bit_do_study: "Resumo para estudar", bit_do_study_t: "Faça uma nota de estudo com isto: resumo, conceitos-chave, flashcards e autoavaliação.", bit_do_cards: "Flashcards", bit_do_cards_t: "Faça flashcards disto para eu revisar.", bit_do_tasks: "Extrair tarefas e datas", bit_do_tasks_t: "Leia isto e coloque as entregas, prazos e reuniões no meu app.", nav_notes: "Arquivos", sub_notes: "Pastas com notas, quadros e diagramas.", nc_title: "Criar", nc_new: "Novo", nc_note: "Texto em Markdown: anotações, documentação, resumos.", nc_board: "Desenho livre com Excalidraw.", diagrams: "Diagramas", docs: "Documentos", dg_er: "Banco de dados (ER)", dgd_er: "Tabelas, chaves e relações.", dg_klass: "Classes UML", dgd_klass: "Classes, atributos e herança.", dg_usecase: "Casos de uso", dgd_usecase: "Atores e o que fazem no sistema.", dg_sequence: "Sequência", dgd_sequence: "Mensagens entre componentes no tempo.", dg_flow: "Fluxograma", dgd_flow: "Passos, decisões e ciclos.", dg_state: "Máquina de estados", dgd_state: "Estados e transições.", dg_arch: "Arquitetura", dgd_arch: "Serviços, clientes e bancos de dados.", dg_gantt: "Gantt", dgd_gantt: "Cronograma do projeto.", diagram_err: "Erro de sintaxe:", syntax: "Sintaxe", loading: "Carregando…", cancel: "Cancelar", mode: "Modo", mode_d: "Adapta menus, início e modelos ao seu jeito de trabalhar.", mode_student: "Estudante", mode_student_d: "Aulas, entregas, hábitos e sessões de estudo.", mode_engineer: "Engenheiro", mode_engineer_d: "Projetos primeiro, diagramas (UML, ER, arquitetura) e quadros.", mode_set: "Modo {m} ativado", area: "Área / repo", lib_empty: "Vazio. Crie uma pasta e dentro dela notas, quadros ou diagramas.", bit_talk: "Conversar", bit_task: "Tarefa adicionada", bit_done: "Tarefa feita", bit_updated: "Tarefa atualizada", bit_event: "Bloco na agenda", bit_project: "Projeto criado", bit_note: "Nota salva", bit_need_acct: "Entre na sua conta para falar com o Bit: a IA precisa dela.", bit_offline: "Você está offline.", bit_doc_default: "Organize este documento no app.", bit_hi: "Oi{n}! Eu sou o Bit.", bit_intro: "Me diga o que você precisa fazer, cole o programa da disciplina ou anexe um PDF, e eu coloco nas suas tarefas, agenda, projetos e notas.", bit_s1: "O que tenho pendente esta semana?", bit_s2: "Amanhã às 15h tenho reunião do grupo do projeto de Banco de dados", bit_s3: "Planeje minhas sessões de estudo para a próxima prova", bit_s4: "Crie um projeto para meu projeto final de software com as etapas", bit_ph: "Mensagem para o Bit…", bit_clear: "Nova conversa", bit_clear_q: "Começar uma nova conversa? Esta será apagada deste dispositivo.", bit_note_ask: "Leia esta nota e organize o que ela diz: tarefas, datas e o que eu devo lembrar.", bit_reading: "Lendo arquivo…", bit_no_text: "Não consegui ler texto desse arquivo.", bit_refusal: "Não posso ajudar com isso. Tente pedir de outra forma.", bit_err: "O Bit não conseguiu responder agora. Tente de novo em instantes.", bit_err_key: "O Bit ainda não está conectado a uma IA. Opção grátis e sem cartão: crie uma chave em console.groq.com e adicione como GROQ_API_KEY em Supabase → Edge Functions → Secrets.", bit_cut: "O plano grátis lê cerca das 6 primeiras páginas do arquivo; divida PDFs longos.", bit_err_badkey: "A chave de IA salva no Supabase não é válida. Verifique {p}.", bit_err_rate: "Muitas mensagens seguidas. Espere alguns segundos.", bit_err_auth: "Sua sessão expirou. Entre de novo.", bit_err_long: "É longo demais para uma mensagem. Tente um arquivo menor.", bit_err_deploy: "A função do Bit no servidor ainda não está instalada.", ai_model: "Modelo de IA", ai_model_d: "O Groq é grátis e sem cartão (com limite diário); Gemini e Claude Haiku precisam da própria chave.", background: "Fundo", background_d: "Escolha o clima do seu espaço.", accent: "Cor de destaque", accent_d: "Botões, destaques e o timer.", bg_plain: "Liso", bg_aurora: "Aurora", bg_sunset: "Pôr do sol", bg_ocean: "Oceano", bg_forest: "Floresta", bg_grid: "Planta técnica", bg_landscape: "Paisagem", new_folder: "Nova pasta", edit_folder: "Pasta", folder_ph: "ex. Semestre 5 / Banco de dados", inside: "Dentro de", root: "Todos os arquivos", subfolder: "Subpasta", t_del_folder: "Apagar esta pasta? Notas e quadros vão para a pasta acima.", note: "Nota", move_to: "Mover para pasta", mode_edit: "Escrever", mode_split: "Dividir", mode_preview: "Ler", nav_projects: "Projetos", nav_board: "Quadro", nav_more: "Mais", projects: "Projetos", sub_projects: "Quadros para levar o trabalho de pendente a feito.", new_project: "Novo projeto", edit_project: "Editar projeto", no_projects: "Ainda não há projetos. Crie um para organizar tarefas, notas e quadros juntos.", project: "Projeto", status: "Status", st_todo: "A fazer", st_doing: "Em andamento", st_done: "Feito", drop_here: "Solte tarefas aqui", x_of_y: "{a} de {b} feitas", name: "Nome", description: "Descrição", project_ph: "ex. Projeto final de Banco de dados", t_del_project: "Apagar este projeto? As tarefas continuam em Tarefas.", no_project: "Sem projeto", search_notes: "Buscar notas", untitled: "Sem título", empty_note: "Nota vazia", no_notes: "Ainda não há notas. Escreva a primeira.", no_results: "Sem resultados.", pick_note: "Escolha uma nota ou crie uma nova.", new_note: "Nova nota", note_ph: "Comece a escrever…  # título, - lista, - [ ] tarefa, **negrito**", pin: "Fixar", preview: "Visualizar", delete: "Apagar", saved: "Salvo", just_now: "agora", min_ago: "há {n} min", h_ago: "há {n} h", t_del_note: "Apagar esta nota?", sub_board: "Desenhe diagramas, mapas mentais e esboços.", new_board: "Novo quadro", no_boards: "Ainda não há quadros. Crie um para desenhar e estudar de forma visual.", n_shapes: "{n} formas", t_del_board: "Apagar este quadro?", meeting: "Reunião", meet_link: "Link da reunião (opcional)", join: "Entrar", live: "ao vivo", bit_tracks: "Lofi do Bit", live_radio: "Rádio ao vivo", all_music: "Todas as músicas", radio_stop: "Parar rádio", auth_prev: "Agora · pronto para um pomodoro de 25 min", guest_short: "Convidado", streak_d: "Dias seguidos com um pomodoro", overdue_x: "{n} atrasadas", all_clear: "Nada atrasado", schedule_today: "Agenda de hoje", sched_empty: "Nenhuma aula ou bloco hoje. Planeje seu tempo na agenda.", free_time: "Tempo livre", due_label: "Prazo", open_focus: "Abrir foco", assistant: "Bit · seu assistente", habits_today: "Hábitos de hoje", activity: "Atividade de hoje", act_empty: "Nada ainda. Termine um pomodoro para registrar a primeira sessão.", act_pomo: "Pomodoro · {s}", act_done: "Concluída · {t}", act_habit: "Hábito · {t}", general: "Geral", sub_tasks: "{n} abertas · {l} atrasadas", sub_cal: "Planeje sua semana e veja quando está livre.", sub_habits: "Pequenas vitórias diárias somam.", sub_settings: "Conta, aparência e preferências.", sub_focus: "Uma tarefa por vez.", appearance: "Aparência", theme: "Tema", theme_system: "Sistema", theme_light: "Claro", theme_dark: "Escuro", lang_d: "Idioma de todo o app.", theme_d: "Igual ao dispositivo ou escolha um.", guest_t: "Você está usando o Estudio sem conta", guest_d: "Entre para sincronizar seus dados entre dispositivos.", sign_in_btn: "Entrar ou criar conta", focus_set: "Timer de foco", profile: "Perfil", name_d: "Como o Bit deve te chamar?", clock_set: "Modo relógio", clock_d: "Relógio em tela cheia que fica ligado enquanto você estuda.", notif: "Notificações", data_d: "Baixe um backup ou importe tarefas.", fs_d: "Oculta as barras do navegador.", music: "Música", sync_now: "Sincronizar", edit: "Editar", n_due: "{n} entregas",
    nav_home: "Início", nav_focus: "Foco", nav_tasks: "Tarefas", nav_cal: "Agenda", nav_habits: "Hábitos", nav_settings: "Ajustes",
    clock_btn: "Relógio", today: "Hoje", tomorrow: "Amanhã", yesterday: "Ontem", morning: "Manhã", afternoon: "Tarde", night: "Noite",
    phase_amanecer: "amanhecer", phase_dia: "dia", phase_atardecer: "pôr do sol", phase_noche: "noite",
    now_label: "Agora", until: "até", next_class: "Próximo", in_time: "em {t}", no_classes: "Nada agendado",
    pomodoros: "pomodoros", min_focus: "min foco", streak: "sequência", habits_n: "Hábitos: {a}/{b}",
    tile_pomo: "Pomodoro", tile_pomo_run: "{t} rodando", tile_pomo_start: "Começar foco", tile_clock: "Modo relógio", tile_clock_sub: "Sempre ligado",
    tile_task: "Nova tarefa", tile_task_sub: "Com prazo", tile_habits: "Hábitos", tile_habits_sub: "{a} de {b} hoje",
    upcoming: "Próximos prazos", see_all: "Ver todas", nothing_pending: "Nada pendente. Aproveite a paisagem.", git_empty: "nada no registro ainda · faça seu primeiro commit com um pomodoro",
    bit_focus: "Modo foco ativado. Eu cuido do tempo, você se concentra.", bit_late_night: "Já é tarde{name}… dormir também é estudar. Zzz",
    bit_overdue: "Atenção{name}: {n} tarefa(s) atrasada(s). Vamos começar por uma?", bit_class_soon: "{c} começa em {n} min.",
    bit_due_today: "Hoje você tem {n} prazo(s). Um pomodoro de cada vez", bit_goal: "Meta do dia cumprida! {n} pomodoros. Você é uma máquina.",
    bit_gm: "Bom dia", bit_ga: "Boa tarde", bit_ge: "Boa noite", bit_count: "{n} pomodoro(s) hoje.", bit_go: "Vamos começar um pomodoro?",
    focus: "Foco", short_break: "Pausa", long_break: "Pausa longa", m_focus: "Foco {n}", m_short: "Curta {n}", m_long: "Longa {n}",
    start: "Começar", resume: "Continuar", pause: "Pausar", working_on: "Trabalhando em", no_task: "— Sem tarefa —", today_stats: "Hoje: {p} pomodoros · {m} min", clock_screen: "Tela relógio",
    lofi_play: "Lofi do Bit", lofi_pause: "Pausar lofi", rain: "Chuva", radio: "Rádio", vol: "Vol", lofi_note: "O Bit compõe lofi ao vivo, sem internet. \"Rádio\" abre a Lofi Girl (precisa de internet).",
    pomo_done: "Pomodoro concluído! 🎉", pomo_done_b: "Faça uma pausa. {n} hoje.", break_done: "Pausa terminada", break_done_b: "De volta ao foco!",
    tasks: "Tarefas", overdue_n: "{n} atrasadas", by_week: "Por semana", by_subject: "Por matéria", done_f: "Feitas", nothing_today: "Nada para hoje.", no_done: "Nenhuma tarefa concluída ainda.",
    this_week: "Esta semana", next_week: "Próxima semana", overdue: "Atrasadas", in_weeks: "Em {n} semanas", no_date: "Sem data", n_tasks: "{n} tarefa(s)", n_pending: "{n} pendente(s)", pts: "pts",
    no_subject: "Sem matéria", open_canvas: "Abrir no Canvas", pomo_with: "Pomodoro com esta tarefa",
    calendar: "Agenda", day: "Dia", three_days: "3 dias", week: "Semana", free_today: "Livre hoje", free_slots: "Tempo livre", busy: "Ocupado", study_block: "Estudo", personal: "Pessoal",
    new_block: "Reservar tempo", new_class: "Aula", export_cal: "Exportar", no_free: "Sem horários livres neste intervalo.", due_marker: "Prazo", focus_done: "Foco",
    cal_hint: "Toque num horário vazio para reservar tempo.",
    habits: "Hábitos", new_habit: "Hábito", habit_streak: "Sequência: {n} dias", habits_empty: "Crie hábitos como \"Revisar 20 min\", \"Ler\", \"Dormir 7 h\"…",
    pomos_week: "Pomodoros nesta semana", summary: "Resumo", of_focus: "de foco", tasks_done: "tarefas feitas",
    settings: "Ajustes", account: "Conta e sincronização", synced_note: "Seus dados sincronizam entre todos os seus dispositivos.", logout: "Sair",
    login_note: "Entre com a mesma conta em todos os seus dispositivos para manter tudo sincronizado. Qualquer pessoa pode criar a sua conta; cada uma só vê os próprios dados.",
    email: "E-mail", password: "Senha (mín. 8)", login: "Entrar", signup: "Criar conta",
    language: "Idioma", landscape: "paisagem", scene: "Cena", scene_auto: "Automática (pela hora)", scene_amanecer: "Amanhecer", scene_dia: "Dia", scene_atardecer: "Pôr do sol", scene_noche: "Noite",
    effects: "Efeitos", petals: "Pétalas de sakura caindo", clock_mode: "Modo relógio", clock_color: "Com paisagem (colorido)", clock_black: "Preto (economiza bateria)", quotes_on: "Frases motivacionais",
    fullscreen: "Tela cheia", lock_note: "Para travar o celular neste app: Android → \"Fixar app\"; iPhone → \"Acesso Guiado\".",
    s_focus: "Foco (min)", s_short: "Pausa curta", s_long: "Pausa longa", s_every: "Longa a cada N", s_goal: "Meta diária de pomodoros", s_name: "Seu nome (para o Bit)",
    s_auto: "Iniciar pausa automaticamente", s_sound: "Som", reminders: "lembretes", s_rc: "Antes da aula (min)", s_rt: "Antes do prazo (min)",
    rem_note: "Os lembretes aparecem com o app aberto (ou no modo relógio). Para lembretes com o app fechado, use \"+ Google Calendar\" em cada tarefa e \"Exportar\" na Agenda.",
    allow_notif: "Permitir notificações", data: "Dados", export: "Exportar cópia", import: "Importar", day_range: "Horas da agenda", day_from: "De", day_to: "Até",
    new_task: "nova tarefa", edit_task: "editar tarefa", what: "O que precisa ser feito", what_ph: "Ex: Lista de cálculo", subject: "Matéria", due_date: "Prazo", time: "Hora",
    priority: "Prioridade", low: "Baixa", medium: "Média", high: "Alta", notes: "Notas", delete: "Apagar", cancel: "Cancelar", save: "Salvar",
    edit_class: "editar aula", new_class_t: "nova aula", class_ph: "Ex: Álgebra linear", weekday: "Dia", start_t: "Início", end_t: "Fim", room: "Sala / link", teacher: "Professor", color: "Cor",
    new_block_t: "reservar tempo", edit_block: "editar bloco", block_title: "Título", block_ph: "Ex: Estudar cálculo", type: "Tipo", date: "Data",
    edit_habit: "editar hábito", new_habit_t: "novo hábito", habit: "Hábito", habit_ph: "Ex: Revisar anotações 20 min", icon: "Ícone",
    t_need_title: "Escreva o que precisa ser feito", t_task_saved: "Tarefa salva", t_del_task: "Apagar esta tarefa?", t_need_subject: "Escreva a matéria", t_end_after: "O fim deve ser depois do início",
    t_class_saved: "Aula salva", t_del_class: "Apagar esta aula?", t_add_classes: "Adicione aulas primeiro", t_need_habit: "Escreva o hábito", t_del_habit: "Apagar este hábito?",
    t_block_saved: "Tempo reservado", t_del_block: "Apagar este bloco?", t_need_block: "Escreva um título",
    t_cred: "E-mail e senha de pelo menos 8 caracteres", t_signed_in: "Sessão iniciada! Sincronizando…", t_created: "Conta criada ✔", t_bad_login: "E-mail ou senha incorretos", t_confirm_first: "Confirme seu e-mail primeiro (veja sua caixa de entrada)",
    check_email: "Verifique seu e-mail", check_email_b: "Enviamos um link de confirmação para <b>{e}</b>. Abra-o (mesmo que a página não carregue, a conta fica confirmada) e depois volte aqui e toque em <b>Entrar</b>.", got_it: "Entendi",
    t_logout: "Sair neste dispositivo? Seus dados ficam salvos na nuvem.", t_synced: "Sincronizado", t_notif_on: "Notificações ativadas", t_notif_off: "Notificações não permitidas", t_notif_na: "Este navegador não suporta notificações web",
    t_saved: "Salvo", t_imported: "{n} itens importados", t_bad_file: "Arquivo inválido", t_fs_install: "Instale como app para usar tela cheia", t_fs_ios: "No iPhone: instale com Compartilhar → Adicionar à Tela de Início", t_fs_na: "Tela cheia indisponível aqui",
    class_in: "Aula em {n} min", due_soon: "Prazo próximo: {t}", due_at: "Vence às {t}", due_today_s: "Vence hoje",
    tap_exit: "toque para sair", aod_focus: "Foco", aod_break: "Pausa", aod_paused: "(pausado)", aod_due: "Prazo: {t}",
    welcome: "Oi! Eu sou o <b>Bit</b>, seu parceiro de estudo.", welcome_b: "Aqui você tem pomodoro, tarefas com prazos, uma agenda com seu tempo livre, hábitos, música lofi e um <b>modo relógio</b> para deixar o celular na mesa.",
    welcome_c: "Para sincronizar entre dispositivos, crie sua conta em Ajustes.", lets_go: "Vamos!",
    quotes: ["Pequenos passos todos os dias viram grandes resultados.", "Você não precisa se sentir pronto. Precisa começar.", "Foque nos próximos 25 minutos. Só isso.", "Progresso, não perfeição.",
      "O difícil é começar. Você já está aqui.", "Disciplina é escolher o que você mais quer em vez do que quer agora.", "Todo especialista já foi um iniciante que não desistiu.",
      "Uma tarefa de cada vez. Um dia de cada vez.", "Seu eu do futuro está olhando. Deixe-o orgulhoso.", "Descansar faz parte do plano, não é uma pausa dele.", "Aprenda hoje para que amanhã seja mais fácil.",
      "Constância vence intensidade.", "Feito é melhor que perfeito.", "Você está construindo algo. Continue.", "Mente calma, código claro.", "Uma hora tranquila de foco pode mudar sua semana."]
  }
};
D.en.auth_google = "Google";
D.en.auth_github = "GitHub";
D.en.auth_provider_soon = "In development";
D.en.auth_connecting = "Connecting…";
D.en.auth_err = "Could not complete sign-in. Try again.";
D.en.auth_cancelled = "Sign-in was cancelled.";
D.es.auth_google = "Google";
D.es.auth_github = "GitHub";
D.es.auth_provider_soon = "En desarrollo";
D.es.auth_connecting = "Conectando…";
D.es.auth_err = "No se pudo completar el inicio de sesión. Inténtalo de nuevo.";
D.es.auth_cancelled = "Inicio de sesión cancelado.";
D.pt.auth_google = "Google";
D.pt.auth_github = "GitHub";
D.pt.auth_provider_soon = "Em desenvolvimento";
D.pt.auth_connecting = "Conectando…";
D.pt.auth_err = "Não foi possível concluir o login. Tente novamente.";
D.pt.auth_cancelled = "Login cancelado.";
D.en.back_home = "Back";
D.en.legal_privacy = "Privacy";
D.en.legal_privacy_b = "Estudio stores your account email, the content you create and your preferences. Everything lives on your device and, when you sign in, in your own Supabase account. It is never sold, shared with advertisers or used to track you. To delete your account or data, open an issue at github.com/jdswe/estudio.";
D.en.legal_terms = "Terms";
D.en.legal_terms_b = "Estudio is a study app provided as is, without warranty. Use it lawfully, keep your own backups and do not rely on it for exams or legal deadlines. The lofi music is generated locally; live radio and external links belong to their owners.";
D.en.legal_cookies = "Cookies";
D.en.legal_cookies_b = "Estudio does not use advertising or tracking cookies. Your session and settings stay in your browser local storage, and the service worker caches the app so it works offline. Clearing the site data removes them.";
D.en.legal_terms_full = "Terms of use";
D.en.legal_privacy_full = "Privacy policy";
D.en.err_pending_owner = "Sign in with the account that made the pending changes in this browser.";
D.pt.so_title = "Há alterações não sincronizadas";
D.pt.so_body = "Alterações deste dispositivo que ainda não estão na nuvem: {n}. Se você sair agora, elas serão perdidas.";
D.pt.so_offline = "Você está sem conexão. Conecte-se à internet e tente de novo.";
D.pt.so_reason = "O servidor respondeu: {r}";
D.pt.so_retry = "Tentar de novo";
D.pt.so_stuck = "Estes não podem ser enviados:";
D.pt.so_too_big = "grande demais para sincronizar (mais de 1 MB)";
D.pt.so_quota = "o armazenamento da sua conta está cheio (100 MB)";
D.pt.so_discard = "Sair e descartar {n}";
D.es.so_title = "Hay cambios sin sincronizar";
D.es.so_body = "Cambios de este dispositivo que aún no están en la nube: {n}. Si cierras sesión ahora, se perderán.";
D.es.so_offline = "Estás sin conexión. Conéctate a internet e inténtalo de nuevo.";
D.es.so_reason = "El servidor respondió: {r}";
D.es.so_retry = "Reintentar";
D.es.so_stuck = "Estos no se pueden subir:";
D.es.so_too_big = "demasiado grande para sincronizar (más de 1 MB)";
D.es.so_quota = "el almacenamiento de tu cuenta está lleno (100 MB)";
D.es.so_discard = "Cerrar sesión y descartar {n}";
D.en.so_title = "Some changes haven't synced";
D.en.so_body = "Changes on this device that are not in the cloud yet: {n}. If you sign out now, they will be lost.";
D.en.so_offline = "You're offline. Connect to the internet and try again.";
D.en.so_reason = "The server said: {r}";
D.en.so_retry = "Try again";
D.en.so_stuck = "These can't upload:";
D.en.so_too_big = "too big to sync (over 1 MB)";
D.en.so_quota = "your account's storage is full (100 MB)";
D.en.so_discard = "Sign out and discard {n}";
D.en.method_current = "Account";
D.en.method_email = "Email";
D.en.method_note = "Email, Google and GitHub are separate Estudio accounts, each with its own data.";
D.en.saving = "Saving…";
D.en.del_acct = "Delete account";
D.en.del_acct_d = "Permanently delete your account and everything synced to it.";
D.en.del_acct_q = "Delete your account?";
D.en.del_acct_b = "Your {m} account will be deleted: its tasks, notes, calendar, habits, Bit chats and settings, in the cloud and on this device, and you can no longer sign in to it. Your other Estudio accounts, if you have any, are not touched. This cannot be undone.";
D.en.del_acct_type = "Type {w} to confirm";
D.en.del_acct_word = "DELETE";
D.en.del_acct_busy = "Deleting…";
D.en.del_acct_done = "Your account and data were deleted.";
D.en.del_acct_err = "Couldn't delete the account. Check your connection and try again.";
D.en.notice_t = "Cookies and storage";
D.en.notice_b = "Estudio only stores what it needs to work on this device: your session, settings and an offline copy. No ads, no tracking.";
D.en.notice_more = "Learn more";
D.en.notice_ok = "Got it";
D.en.email_taken = "This email already belongs to an Estudio account created with Google or GitHub. To create your email account, use \"Forgot password?\" on the sign-in tab to set a password.";
D.en.photo = "Photo";
D.en.photo_d = "Shown only to you, on your devices.";
D.en.photo_change = "Change photo";
D.en.photo_remove = "Remove";
D.en.photo_saved = "Photo updated";
D.en.photo_removed = "Photo removed";
D.en.photo_err = "Couldn't use that image. Try a JPG, PNG or WebP.";
D.en.username = "Username";
D.en.username_d = "3 to 20 lowercase letters, numbers or _. Unique in Estudio.";
D.en.username_invalid = "Use 3 to 20 lowercase letters, numbers or _.";
D.en.username_taken = "That username is taken.";
D.en.username_reserved = "That username can't be used.";
D.en.username_saved = "Username saved";
D.en.username_err = "Couldn't save. Check your connection.";
D.en.save = "Save";
D.en.push_closed = "Remind me when Estudio is closed";
D.en.push_closed_d = "Class and deadline reminders arrive on this browser even with the tab closed.";
D.en.push_on = "Reminders on for this browser";
D.en.push_off = "Reminders off for this browser";
D.en.push_err = "Couldn't turn reminders on. Check your connection.";
D.en.push_na = "This browser can't receive reminders while closed. On iPhone, add Estudio to the Home Screen first.";
D.en.push_service = "This browser's push service is off or unavailable, so it can't receive reminders while closed. In Brave, turn on \"Use Google services for push messaging\" in Settings → Privacy, or try Chrome, Edge or Firefox.";
D.en.welcome_first = "Welcome to Estudio, {n}! I'm <b>Bit</b>.";
D.en.welcome_back = "Welcome back, {n}!";
D.en.welcome_first_anon = "Welcome to Estudio! I'm <b>Bit</b>.";
D.en.welcome_back_anon = "Welcome back!";
D.en.skip = "Skip";
D.en.legal_consent = "By continuing you accept the {terms} and the {privacy}.";
D.es.back_home = "Volver";
D.es.legal_privacy = "Privacidad";
D.es.legal_privacy_b = "Estudio guarda el correo de tu cuenta, el contenido que creas y tus preferencias. Todo vive en tu dispositivo y, al iniciar sesión, en tu propia cuenta de Supabase. Nunca se vende, se comparte con anunciantes ni se usa para rastrearte. Para borrar tu cuenta o tus datos, abre un issue en github.com/jdswe/estudio.";
D.es.legal_terms = "Términos";
D.es.legal_terms_b = "Estudio es una app de estudio que se ofrece tal cual, sin garantía. Úsala de forma legal, conserva tus propias copias de seguridad y no dependas de ella para exámenes o plazos legales. La música lofi se genera en tu dispositivo; la radio en vivo y los enlaces externos pertenecen a sus dueños.";
D.es.legal_cookies = "Cookies";
D.es.legal_cookies_b = "Estudio no usa cookies publicitarias ni de seguimiento. Tu sesión y tus ajustes quedan en el almacenamiento local del navegador, y el service worker guarda la app para que funcione sin internet. Al borrar los datos del sitio se eliminan.";
D.es.legal_terms_full = "Términos de uso";
D.es.legal_privacy_full = "Política de privacidad";
D.es.err_pending_owner = "Inicia sesión con la cuenta que hizo los cambios pendientes en este navegador.";
D.es.method_current = "Cuenta";
D.es.method_email = "Correo";
D.es.method_note = "Correo, Google y GitHub son cuentas de Estudio separadas, cada una con sus propios datos.";
D.es.saving = "Guardando…";
D.es.del_acct = "Eliminar cuenta";
D.es.del_acct_d = "Borra para siempre tu cuenta y todo lo sincronizado.";
D.es.del_acct_q = "¿Eliminar tu cuenta?";
D.es.del_acct_b = "Se eliminará tu cuenta de {m}: sus tareas, notas, calendario, hábitos, chats con Bit y ajustes, en la nube y en este dispositivo, y ya no podrás entrar a ella. Tus otras cuentas de Estudio, si las tienes, no se tocan. No se puede deshacer.";
D.es.del_acct_type = "Escribe {w} para confirmar";
D.es.del_acct_word = "ELIMINAR";
D.es.del_acct_busy = "Eliminando…";
D.es.del_acct_done = "Tu cuenta y tus datos se eliminaron.";
D.es.del_acct_err = "No se pudo eliminar la cuenta. Revisa tu conexión e inténtalo de nuevo.";
D.es.notice_t = "Cookies y almacenamiento";
D.es.notice_b = "Estudio solo guarda lo necesario para funcionar en este dispositivo: tu sesión, tus ajustes y una copia sin conexión. Sin anuncios ni rastreo.";
D.es.notice_more = "Más información";
D.es.notice_ok = "Entendido";
D.es.email_taken = "Este correo ya pertenece a una cuenta de Estudio creada con Google o GitHub. Para crear tu cuenta con correo, usa \"¿Olvidaste tu contraseña?\" en la pestaña Entrar y define una contraseña.";
D.es.photo = "Foto";
D.es.photo_d = "Solo la ves tú, en tus dispositivos.";
D.es.photo_change = "Cambiar foto";
D.es.photo_remove = "Quitar";
D.es.photo_saved = "Foto actualizada";
D.es.photo_removed = "Foto eliminada";
D.es.photo_err = "No se pudo usar esa imagen. Prueba con JPG, PNG o WebP.";
D.es.username = "Nombre de usuario";
D.es.username_d = "De 3 a 20 letras minúsculas, números o _. Único en Estudio.";
D.es.username_invalid = "Usa de 3 a 20 letras minúsculas, números o _.";
D.es.username_taken = "Ese nombre de usuario ya está en uso.";
D.es.username_reserved = "Ese nombre de usuario no se puede usar.";
D.es.username_saved = "Nombre de usuario guardado";
D.es.username_err = "No se pudo guardar. Revisa tu conexión.";
D.es.save = "Guardar";
D.es.push_closed = "Recordarme con Estudio cerrado";
D.es.push_closed_d = "Los avisos de clases y entregas llegan a este navegador aunque cierres la pestaña.";
D.es.push_on = "Recordatorios activados en este navegador";
D.es.push_off = "Recordatorios desactivados en este navegador";
D.es.push_err = "No se pudieron activar los recordatorios. Revisa tu conexión.";
D.es.push_na = "Este navegador no recibe recordatorios cerrado. En iPhone, primero añade Estudio a la pantalla de inicio.";
D.es.push_service = "El servicio de notificaciones push de este navegador está desactivado o no disponible, así que no puede recibir recordatorios con Estudio cerrado. En Brave, activa \"Usar servicios de Google para mensajería push\" en Configuración → Privacidad, o prueba Chrome, Edge o Firefox.";
D.es.welcome_first = "¡Te damos la bienvenida a Estudio, {n}! Soy <b>Bit</b>.";
D.es.welcome_back = "¡Hola de nuevo, {n}!";
D.es.welcome_first_anon = "¡Te damos la bienvenida a Estudio! Soy <b>Bit</b>.";
D.es.welcome_back_anon = "¡Hola de nuevo!";
D.es.skip = "Saltar";
D.es.legal_consent = "Al continuar aceptas los {terms} y la {privacy}.";
D.pt.back_home = "Voltar";
D.pt.legal_privacy = "Privacidade";
D.pt.legal_privacy_b = "O Estudio guarda o e-mail da sua conta, o conteúdo que você cria e suas preferências. Tudo fica no seu dispositivo e, ao entrar, na sua própria conta do Supabase. Nunca é vendido, compartilhado com anunciantes nem usado para rastrear você. Para apagar sua conta ou seus dados, abra uma issue em github.com/jdswe/estudio.";
D.pt.legal_terms = "Termos";
D.pt.legal_terms_b = "O Estudio é um app de estudos oferecido como está, sem garantia. Use de forma legal, mantenha seus próprios backups e não dependa dele para provas ou prazos legais. A música lofi é gerada no dispositivo; o rádio ao vivo e os links externos pertencem aos seus donos.";
D.pt.legal_cookies = "Cookies";
D.pt.legal_cookies_b = "O Estudio não usa cookies de publicidade ou rastreamento. Sua sessão e configurações ficam no armazenamento local do navegador, e o service worker guarda o app para funcionar offline. Ao limpar os dados do site, eles são removidos.";
D.pt.legal_terms_full = "Termos de uso";
D.pt.legal_privacy_full = "Política de privacidade";
D.pt.err_pending_owner = "Entre com a conta que fez as alterações pendentes neste navegador.";
D.pt.method_current = "Conta";
D.pt.method_email = "E-mail";
D.pt.method_note = "E-mail, Google e GitHub são contas do Estudio separadas, cada uma com seus próprios dados.";
D.pt.saving = "Salvando…";
D.pt.del_acct = "Excluir conta";
D.pt.del_acct_d = "Exclui para sempre sua conta e tudo o que foi sincronizado.";
D.pt.del_acct_q = "Excluir sua conta?";
D.pt.del_acct_b = "Sua conta de {m} será excluída: tarefas, notas, calendário, hábitos, conversas com o Bit e configurações, na nuvem e neste dispositivo, e você não poderá mais entrar nela. Suas outras contas do Estudio, se tiver, não são afetadas. Não pode ser desfeito.";
D.pt.del_acct_type = "Digite {w} para confirmar";
D.pt.del_acct_word = "EXCLUIR";
D.pt.del_acct_busy = "Excluindo…";
D.pt.del_acct_done = "Sua conta e seus dados foram excluídos.";
D.pt.del_acct_err = "Não foi possível excluir a conta. Verifique a conexão e tente de novo.";
D.pt.notice_t = "Cookies e armazenamento";
D.pt.notice_b = "O Estudio só guarda o necessário para funcionar neste dispositivo: sua sessão, suas configurações e uma cópia offline. Sem anúncios nem rastreamento.";
D.pt.notice_more = "Saiba mais";
D.pt.notice_ok = "Entendi";
D.pt.email_taken = "Este e-mail já pertence a uma conta do Estudio criada com Google ou GitHub. Para criar sua conta com e-mail, use \"Esqueceu a senha?\" na aba Entrar e defina uma senha.";
D.pt.photo = "Foto";
D.pt.photo_d = "Só você vê, nos seus dispositivos.";
D.pt.photo_change = "Trocar foto";
D.pt.photo_remove = "Remover";
D.pt.photo_saved = "Foto atualizada";
D.pt.photo_removed = "Foto removida";
D.pt.photo_err = "Não foi possível usar essa imagem. Tente JPG, PNG ou WebP.";
D.pt.username = "Nome de usuário";
D.pt.username_d = "De 3 a 20 letras minúsculas, números ou _. Único no Estudio.";
D.pt.username_invalid = "Use de 3 a 20 letras minúsculas, números ou _.";
D.pt.username_taken = "Esse nome de usuário já está em uso.";
D.pt.username_reserved = "Esse nome de usuário não pode ser usado.";
D.pt.username_saved = "Nome de usuário salvo";
D.pt.username_err = "Não foi possível salvar. Verifique sua conexão.";
D.pt.save = "Salvar";
D.pt.push_closed = "Lembrar com o Estudio fechado";
D.pt.push_closed_d = "Os avisos de aulas e prazos chegam a este navegador mesmo com a aba fechada.";
D.pt.push_on = "Lembretes ativados neste navegador";
D.pt.push_off = "Lembretes desativados neste navegador";
D.pt.push_err = "Não foi possível ativar os lembretes. Verifique sua conexão.";
D.pt.push_na = "Este navegador não recebe lembretes fechado. No iPhone, primeiro adicione o Estudio à tela de início.";
D.pt.push_service = "O serviço de notificações push deste navegador está desativado ou indisponível, então ele não recebe lembretes com o Estudio fechado. No Brave, ative \"Usar serviços do Google para mensagens push\" em Configurações → Privacidade, ou tente Chrome, Edge ou Firefox.";
D.pt.welcome_first = "Boas-vindas ao Estudio, {n}! Eu sou o <b>Bit</b>.";
D.pt.welcome_back = "Que bom te ver de novo, {n}!";
D.pt.welcome_first_anon = "Boas-vindas ao Estudio! Eu sou o <b>Bit</b>.";
D.pt.welcome_back_anon = "Que bom te ver de novo!";
D.pt.skip = "Pular";
D.pt.legal_consent = "Ao continuar, você aceita os {terms} e a {privacy}.";
D.en.made_in = "Made with ♥ in Colombia";
D.es.made_in = "Hecho con ♥ en Colombia";
D.pt.made_in = "Feito com ♥ na Colômbia";
D.en.footer_app = "App";
D.es.footer_app = "App";
D.pt.footer_app = "App";
D.en.footer_legal = "Legal";
D.es.footer_legal = "Legal";
D.pt.footer_legal = "Legal";
D.en.sp_connect = "Connect Spotify";
D.en.sp_disconnect = "Disconnect";
D.en.sp_connected = "Spotify connected";
D.en.sp_cancelled = "Spotify sign-in cancelled";
D.en.sp_error = "Spotify did not answer. Try again.";
D.en.sp_rate = "Too many Spotify requests. Wait a moment.";
D.en.sp_no_device = "Open Spotify on a device first";
D.en.sp_no_session = "Connect Spotify again";
D.en.sp_not_configured = "Spotify is not configured yet.";
D.en.sp_prev = "Previous track";
D.en.sp_next = "Next track";
D.es.sp_connect = "Conectar Spotify";
D.es.sp_disconnect = "Desconectar";
D.es.sp_connected = "Spotify conectado";
D.es.sp_cancelled = "Inicio de sesión de Spotify cancelado";
D.es.sp_error = "Spotify no respondió. Inténtalo de nuevo.";
D.es.sp_rate = "Demasiadas peticiones a Spotify. Espera un momento.";
D.es.sp_no_device = "Abre Spotify en un dispositivo primero";
D.es.sp_no_session = "Vuelve a conectar Spotify";
D.es.sp_not_configured = "Spotify aún no está configurado.";
D.es.sp_prev = "Pista anterior";
D.es.sp_next = "Pista siguiente";
D.pt.sp_connect = "Conectar Spotify";
D.pt.sp_disconnect = "Desconectar";
D.pt.sp_connected = "Spotify conectado";
D.pt.sp_cancelled = "Login do Spotify cancelado";
D.pt.sp_error = "O Spotify não respondeu. Tente novamente.";
D.pt.sp_rate = "Muitas solicitações ao Spotify. Espere um momento.";
D.pt.sp_no_device = "Abra o Spotify em um dispositivo primeiro";
D.pt.sp_no_session = "Conecte o Spotify novamente";
D.pt.sp_not_configured = "O Spotify ainda não está configurado.";
D.pt.sp_prev = "Faixa anterior";
D.pt.sp_next = "Próxima faixa";
D.en.landing_live_1 = "Focusing on Calculus · 25 min";
D.en.landing_live_2 = "Writing your study note…";
D.en.landing_live_3 = "Organizing your week…";
D.en.landing_live_4 = "Taking a 5-minute break";
D.es.landing_live_1 = "Enfocado en Cálculo · 25 min";
D.es.landing_live_2 = "Escribiendo tu nota de estudio…";
D.es.landing_live_3 = "Organizando tu semana…";
D.es.landing_live_4 = "Descanso de 5 minutos";
D.pt.landing_live_1 = "Focado em Cálculo · 25 min";
D.pt.landing_live_2 = "Escrevendo sua nota de estudo…";
D.pt.landing_live_3 = "Organizando sua semana…";
D.pt.landing_live_4 = "Descanso de 5 minutos";
D.en.rights = "All rights reserved";
D.es.rights = "Todos los derechos reservados";
D.pt.rights = "Todos os direitos reservados";
var lang = localStorage.getItem("es.lang") || "en";
if (!D[lang]) lang = "en";
const I18N = {
  get lang() { return lang; },
  set: function (l) { if (D[l]) { lang = l; localStorage.setItem("es.lang", l); document.documentElement.lang = l; } },
  locale: function () { return D[lang].locale; },
  quotes: function () { return D[lang].quotes; },
  langs: [["en", "English"], ["es", "Español"], ["pt", "Português"]]
};
const T = function (k, v) {
  var s = D[lang][k]; if (s == null) s = D.en[k]; if (s == null) return k;
  if (v) s = s.replace(/\{(\w+)\}/g, function (m, x) { return v[x] != null ? v[x] : m; });
  // plurales simples: "(s)" desaparece si n == 1
  if (v && v.n != null) s = s.replace(/\(s\)/g, v.n == 1 ? "" : "s");
  return s;
};
document.documentElement.lang = lang;

export { I18N, T };
