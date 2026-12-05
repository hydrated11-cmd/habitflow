/* =========================================================
   HABITFLOW — Premium Habit & Productivity Dashboard
   Vanilla JavaScript + Chart.js
   LocalStorage compatible with:
   ht_habits_v1
   ht_history_v1
   ht_settings_v1
   ht_goals_v1
========================================================= */

"use strict";

const runtime = window.HabitFlowModules;

if (!runtime) {
    throw new Error("HabitFlow runtime modules did not load.");
}

const stateModule = runtime;
const storage = runtime;
const dom = runtime;
const pageNavigation = runtime;
const logic = runtime.logic;
const bindGlobalEvents = runtime.setupGlobalEvents;

/* =========================================================
   CONFIG — single source of truth lives in src/state.js
========================================================= */

const APP_VERSION = runtime.APP_VERSION;
const STORAGE_KEYS = runtime.STORAGE_KEYS;
const DEFAULT_HABITS = runtime.DEFAULT_HABITS;
const DEFAULT_SETTINGS = runtime.DEFAULT_SETTINGS;
const CATEGORIES = runtime.CATEGORIES;

const QUOTES = [
    "Consistency beats motivation.",
    "1% better every day.",
    "Don't break the chain.",
    "Small steps, big results.",
    "Progress, not perfection.",
    "Your future self will thank you.",
    "Discipline creates freedom.",
    "Show up. Keep going.",
    "Success is built one day at a time.",
];

const ICONS = [
    "⚽",
    "📚",
    "📝",
    "🏋️",
    "💧",
    "😴",
    "📖",
    "🧘",
    "🏃",
    "🚴",
    "🎯",
    "💻",
    "🧠",
    "🎨",
    "🎵",
    "🥗",
    "☀️",
    "🌙",
    "🔥",
    "⭐",
];

/* =========================================================
   APPLICATION STATE
========================================================= */

const state = stateModule.state;

/* =========================================================
   DOM HELPERS
========================================================= */

const LEGACY_SELECTOR_MAP = Object.freeze({
    "#habit-form": "#habitForm",
    "#goal-form": "#goalForm",
    "#habit-modal": "#habitModal",
    "#goal-modal": "#goalModal",
    "#habit-name": "#habitNameInput",
    "#habit-icon": "#habitIconInput",
    "#habit-category": "#habitCategoryInput",
    "#habit-target": "#habitTargetInput",
    "#goal-name": "#goalNameInput",
    "#goal-target": "#goalTargetInput",
    "#goal-progress": "#goalProgressInput",
    "#daily-completion-chart": "#dailyChart",
    "#weekly-completion-chart": "#weeklyChart",
    "#monthly-completion-chart": "#monthlyChart",
    "#import-file": "#importFileInput",
    "[data-habit-modal-title]": "#habitModalTitle",
    "[data-goal-modal-title]": "#goalModalTitle",
});

const resolveSelector = (selector) => LEGACY_SELECTOR_MAP[selector] || selector;
const $ = (selector, parent = document) =>
    dom.$(resolveSelector(selector), parent);
const $$ = (selector, parent = document) =>
    dom.$$(resolveSelector(selector), parent);

const createElement = dom.createElement;

/* =========================================================
   SAFE TEXT
========================================================= */

const escapeHTML = dom.escapeHTML;

/* =========================================================
   STORAGE
========================================================= */

function loadStorage() {
    storage.loadStorage();
}

function saveHabits() {
    storage.saveHabits();
}

function saveHistory() {
    storage.saveHistory();
}

function saveSettings() {
    storage.saveSettings();
}

function saveGoals() {
    storage.saveGoals();
}

function clone(value) {
    return storage.clone(value);
}

/* =========================================================
   DATA NORMALIZATION — delegates to src/logic.js
========================================================= */

function normalizeHabits(habits) {
    return logic.normalizeHabits(habits, DEFAULT_HABITS, CATEGORIES);
}

function normalizeHistory(history) {
    return logic.normalizeHistory(history);
}

function normalizeGoals(goals) {
    return logic.normalizeGoals(goals);
}

/* =========================================================
   DATE UTILITIES — delegates to src/logic.js
========================================================= */

const dateKey = logic.dateKey;
const startOfDay = logic.startOfDay;
const isSameDay = logic.isSameDay;
const daysInMonth = logic.daysInMonth;
const addDays = logic.addDays;
const formatDate = logic.formatDate;
const formatMonth = logic.formatMonth;

function startOfWeek(date) {
    return logic.startOfWeek(date, state.settings.weekStart);
}

/* =========================================================
   INITIALIZATION
========================================================= */

document.addEventListener("DOMContentLoaded", init);

function init() {
    initializeDomCompatibility();
    loadStorage();

    applySettings();
    setupNavigation();
    setupGlobalEvents();
    setupModalEvents();
    setupSettingsEvents();
    populateIconPicker();

    // Let storage.js surface save failures through our toast UI.
    runtime.showToast = showToast;

    // Multi-tab sync: reload state when another tab writes our keys.
    window.addEventListener("storage", (event) => {
        if (Object.values(STORAGE_KEYS).includes(event.key)) {
            loadStorage();
            applySettings();
            renderApp();
        }
    });

    // Re-apply when the OS color scheme flips and theme is "system".
    window
        .matchMedia("(prefers-color-scheme: dark)")
        .addEventListener("change", () => {
            if (state.settings.theme === "system") applySettings();
        });

    setupKeyboardShortcuts();
    registerServiceWorker();

    renderApp();
    rotateQuote();

    setInterval(rotateQuote, 8000);
}

/* =========================================================
   PWA
========================================================= */

function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    // file:// and insecure origins have no service worker — skip quietly.
    if (!window.isSecureContext) return;

    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("sw.js", { scope: "./" })
            .catch((error) => {
                console.warn(
                    "HabitFlow: service worker registration failed:",
                    error,
                );
            });
    });
}

/* =========================================================
   KEYBOARD SHORTCUTS
========================================================= */

function setupKeyboardShortcuts() {
    document.addEventListener("keydown", (event) => {
        // Never hijack typing, or while a modal/dialog is open.
        const tag = event.target && event.target.tagName;
        const typing =
            tag === "INPUT" ||
            tag === "TEXTAREA" ||
            tag === "SELECT" ||
            (event.target && event.target.isContentEditable);

        if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

        const modalOpen = [
            ...document.querySelectorAll(".modal-backdrop"),
        ].some((modal) => !modal.hidden);
        if (modalOpen && event.key !== "?") return;

        switch (event.key) {
            case "n":
                event.preventDefault();
                openHabitModal();
                break;

            case "g":
                event.preventDefault();
                openGoalModal();
                break;

            case "t":
                event.preventDefault();
                // Mirror the Today button's configured behaviour.
                if (
                    state.settings.todayBehavior === "dashboard" ||
                    state.settings.todayBehavior === "calendar"
                ) {
                    navigate(state.settings.todayBehavior);
                } else {
                    state.currentDate = new Date();
                    renderApp();
                }
                break;

            case "1":
            case "2":
            case "3":
            case "4":
            case "5": {
                const pages = [
                    "dashboard",
                    "calendar",
                    "statistics",
                    "goals",
                    "settings",
                ];
                event.preventDefault();
                navigate(pages[Number(event.key) - 1]);
                break;
            }

            case "?":
                event.preventDefault();
                toggleShortcutHelp();
                break;
        }
    });
}

function toggleShortcutHelp() {
    let overlay = $("#shortcutHelpOverlay");

    if (!overlay) {
        overlay = createElement("div", "shortcut-help", {
            id: "shortcutHelpOverlay",
            role: "dialog",
            "aria-modal": "true",
            "aria-label": "Keyboard shortcuts",
            hidden: "true",
        });

        overlay.innerHTML = `
            <div class="shortcut-help-panel">
                <div class="shortcut-help-header">
                    <h2>Keyboard shortcuts</h2>
                    <button type="button" class="icon-button" data-close-shortcuts aria-label="Close">✕</button>
                </div>
                <ul class="shortcut-list">
                    <li><kbd>n</kbd><span>New habit</span></li>
                    <li><kbd>g</kbd><span>New goal</span></li>
                    <li><kbd>t</kbd><span>Today / Dashboard</span></li>
                    <li><kbd>1</kbd><span>Dashboard</span></li>
                    <li><kbd>2</kbd><span>Calendar</span></li>
                    <li><kbd>3</kbd><span>Statistics</span></li>
                    <li><kbd>4</kbd><span>Goals</span></li>
                    <li><kbd>5</kbd><span>Settings</span></li>
                    <li><kbd>Esc</kbd><span>Close dialog</span></li>
                    <li><kbd>?</kbd><span>This help</span></li>
                </ul>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.addEventListener("click", (event) => {
            if (
                event.target === overlay ||
                event.target.closest("[data-close-shortcuts]")
            ) {
                overlay.hidden = true;
            }
        });
    }

    overlay.hidden = !overlay.hidden;
}

/*
   The visual markup uses the current v2 IDs while the application logic
   retains its established data-attribute contract. These aliases keep the
   rendering and interaction layer decoupled from presentation-only changes.
*/
function initializeDomCompatibility() {
    const addData = (selector, key, value = "") => {
        document.querySelectorAll(selector).forEach((element) => {
            element.dataset[key] = value;
        });
    };

    document.querySelectorAll(".page[data-page-view]").forEach((page) => {
        page.classList.add("page-section");
        page.dataset.page = page.dataset.pageView;
    });

    addData("#topbarDate", "currentDate");
    addData("#trackerMonthTitle, #calendarMonthTitle", "currentMonth");
    addData("#greeting", "greeting");
    addData("#heroDate", "heroDate");
    addData("#habitTracker", "habitTracker");
    addData("#fullCalendar", "calendarPage");
    addData("#todayHabitsList", "todayOverview");
    addData("#todayProgressBar", "todayProgress");
    addData("#todayHabitsList", "todayList");
    addData("#weeklyCompletion", "weekRate");
    addData("#weeklyBestDay", "weekBest");
    addData("#goalsList", "goalsList");
    addData("#habitPerformanceList", "habitPerformance");
    addData("#bestPerformingHabit", "bestHabit");
    addData("#lowestPerformingHabit", "lowestHabit");
    addData("#motivationQuote", "quote");
    addData("#settingsHabitCount", "settingHabitCount");
    addData("#settingsTrackedDays", "settingTrackedDays");
    addData("#settingsCurrentTheme", "settingTheme");

    const statistics = {
        currentStreak: "#statCurrentStreak, #statisticsCurrentStreak",
        bestStreak: "#statBestStreak, #statisticsBestStreak",
        completionRate: "#statCompletionRate, #statisticsOverall",
        activeHabits: "#statActiveHabits",
        trackedDays: "#statDaysTracked",
    };
    Object.entries(statistics).forEach(([key, selector]) =>
        addData(selector, "stat", key),
    );
    addData("#statisticsOverall", "statPage", "overall");
    addData("#statisticsCurrentStreak", "statPage", "current");
    addData("#statisticsBestStreak", "statPage", "best");
    addData("#statisticsTotalCompleted", "statPage", "completed");

    const actions = {
        "#heroAddHabitBtn, #quickAddHabit": "open-add-habit",
        "#prevMonthBtn, #calendarPrevBtn": "previous-month",
        "#nextMonthBtn, #calendarNextBtn": "next-month",
        "#todayMonthBtn, #calendarTodayBtn": "current-month",
        "#addGoalBtn, #emptyAddGoalBtn": "open-add-goal",
        "#exportDataBtn": "export-data",
        "#importDataBtn": "import-data",
        "#clearHistoryBtn": "clear-history",
        "#resetAppearanceBtn": "reset-appearance",
        "#resetTrackerBtn": "reset-tracker",
        "#closeHabitModalBtn, #cancelHabitBtn, #closeGoalModalBtn, #cancelGoalBtn":
            "close-modal",
    };
    Object.entries(actions).forEach(([selector, action]) =>
        addData(selector, "action", action),
    );
    addData("#deleteHabitBtn", "action", "delete-habit");
    addData("#deleteGoalBtn", "action", "delete-goal");
    addData("#mobileMenuBtn", "action", "toggle-sidebar");
    addData("#sidebarOverlay", "action", "close-sidebar");
    addData(".topbar-right [data-page]", "action", "navigate");
    addData("#fontSizeSetting", "setting", "fontSize");
    addData("#compactModeSetting", "setting", "compactMode");
    addData("#animationsSetting", "setting", "animations");
    addData("#weekStartSetting", "setting", "weekStart");
    addData("#todayBehaviorSetting", "setting", "todayBehavior");
    addData("#reducedMotionSetting", "setting", "reducedMotion");

    document
        .querySelectorAll(".quick-actions-panel [data-page]")
        .forEach((button) => {
            button.addEventListener("click", () =>
                navigate(button.dataset.page),
            );
        });

    document.querySelectorAll(".modal-backdrop").forEach((modal) => {
        modal.addEventListener("click", (event) => {
            if (event.target === modal) closeAllModals();
        });
    });
}

/* =========================================================
   GLOBAL EVENTS
========================================================= */

function setupGlobalEvents() {
    bindGlobalEvents({
        handleAction: (target) => handleGlobalClick({ target }),
        closeAllModals,
        closeSidebar,
    });
}

function handleGlobalClick(event) {
    const target = event.target.closest("[data-action]");

    if (!target) return;

    const action = target.dataset.action;

    switch (action) {
        case "navigate":
            navigate(target.dataset.page);
            break;

        case "previous-month":
            changeMonth(-1);
            break;

        case "next-month":
            changeMonth(1);
            break;

        case "current-month":
            state.currentDate = new Date();
            if (
                state.settings.todayBehavior === "dashboard" ||
                state.settings.todayBehavior === "calendar"
            ) {
                navigate(state.settings.todayBehavior);
            } else {
                renderApp();
            }
            break;

        case "toggle-sidebar":
            toggleSidebar();
            break;

        case "close-sidebar":
            closeSidebar();
            break;

        case "open-add-habit":
            openHabitModal();
            break;

        case "edit-habit":
            openHabitModal(target.dataset.id);
            break;

        case "delete-habit":
            deleteHabit(target.dataset.id || state.editingHabitId);
            break;

        case "toggle-day":
            toggleHabitCompletion(target.dataset.habitId, target.dataset.date);
            break;

        case "open-add-goal":
            openGoalModal();
            break;

        case "edit-goal":
            openGoalModal(target.dataset.id);
            break;

        case "delete-goal":
            deleteGoal(target.dataset.id || state.editingGoalId);
            break;

        case "goal-increase":
            changeGoalProgress(target.dataset.id, 1);
            break;

        case "goal-decrease":
            changeGoalProgress(target.dataset.id, -1);
            break;

        case "toggle-goal":
            toggleGoalCompletion(target.dataset.id);
            break;

        case "export-data":
            exportData();
            break;

        case "import-data":
            triggerImport();
            break;

        case "clear-history":
            clearHistory();
            break;

        case "reset-tracker":
            resetTracker();
            break;

        case "reset-appearance":
            resetAppearance();
            break;

        case "save-profile":
            saveProfile();
            break;

        case "save-data":
            storage.saveHabits();
            storage.saveHistory();
            storage.saveGoals();
            showToast("Tracker data saved.");
            break;

        case "close-modal":
            closeAllModals();
            break;
    }
}

/* =========================================================
   NAVIGATION
========================================================= */

function setupNavigation() {
    pageNavigation.setupNavigation(navigate);
}

function navigate(page) {
    pageNavigation.navigate(page, { renderCurrentPage, closeSidebar });

    const pageTitle = $("#topbarPageTitle");
    const titles = {
        dashboard: "Dashboard",
        calendar: "Calendar",
        statistics: "Statistics",
        goals: "Goals",
        settings: "Settings",
    };
    if (pageTitle) pageTitle.textContent = titles[state.currentPage];
}

function renderNavigation() {
    pageNavigation.renderNavigation();
}

function renderCurrentPage() {
    switch (state.currentPage) {
        case "dashboard":
            renderDashboard();
            break;

        case "calendar":
            renderCalendarPage();
            break;

        case "statistics":
            renderStatistics();
            break;

        case "goals":
            renderGoals();
            break;

        case "settings":
            renderSettings();
            break;
    }
}

/* =========================================================
   MASTER RENDER
========================================================= */

function renderApp() {
    renderNavigation();
    renderTopBar();
    renderHero();
    renderCurrentPage();
    renderTodayOverview();
    renderWeeklySummary();
    renderStatisticsCards();
}

function renderDashboard() {
    renderTopBar();
    renderHero();
    renderStatisticsCards();
    renderHabitTracker();
    renderTodayOverview();
    renderWeeklySummary();
    renderQuote();
    applyDashboardSections();
}

function applyDashboardSections() {
    const sections = state.settings.dashboardSections || {};

    $$("[data-section]").forEach((element) => {
        const key = element.dataset.section;

        if (Object.prototype.hasOwnProperty.call(sections, key)) {
            element.hidden = !sections[key];
        }
    });
}

/* =========================================================
   TOP BAR
========================================================= */

function renderTopBar() {
    const dateElements = $$("[data-current-date]");

    dateElements.forEach((element) => {
        element.textContent = formatDate(new Date(), {
            weekday: "long",
            month: "short",
            day: "numeric",
        });
    });

    const monthElements = $$("[data-current-month]");

    monthElements.forEach((element) => {
        element.textContent = formatMonth(state.currentDate);
    });
}

/* =========================================================
   HERO
========================================================= */

function renderHero() {
    const title = $("[data-greeting]");

    if (!title) return;

    const hour = new Date().getHours();

    let greeting = "Good evening";

    if (hour < 12) {
        greeting = "Good morning";
    } else if (hour < 18) {
        greeting = "Good afternoon";
    }

    const profileName =
        (state.settings.profile && state.settings.profile.name) || "there";

    title.textContent = `${greeting}, ${profileName} 👋`;

    // Keep the sidebar identity block in sync with the saved profile.
    const avatar = $(".profile-avatar");
    const sidebarName = $(".profile-info strong");
    const sidebarBio = $(".profile-info span");

    if (avatar && state.settings.profile) {
        avatar.textContent =
            state.settings.profile.avatar ||
            profileName.charAt(0).toUpperCase() ||
            "H";
        if (state.settings.profile.color) {
            avatar.style.background = state.settings.profile.color;
        }
    }

    if (sidebarName) {
        sidebarName.textContent =
            state.settings.profile?.name || "HabitFlow User";
    }

    if (sidebarBio) {
        sidebarBio.textContent =
            state.settings.profile?.bio || "Personal workspace";
    }

    const date = $("[data-hero-date]");

    if (date) {
        date.textContent = formatDate(new Date(), {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
        });
    }
}

/* =========================================================
   STATISTICS
========================================================= */

function calculateCurrentStreak() {
    return logic.calculateCurrentStreak(state.history, new Date());
}

function calculateBestStreak() {
    return logic.calculateBestStreak(state.history);
}

function hasAnyCompletion(key) {
    return logic.hasAnyCompletion(state.history, key);
}

function getCompletionStats() {
    return logic.getCompletionStats(state.habits, state.history, new Date());
}

function getTrackedDays() {
    return logic.getTrackedDays(state.history);
}

function renderStatisticsCards() {
    const currentStreak = calculateCurrentStreak();

    const bestStreak = calculateBestStreak();

    const stats = getCompletionStats();

    const values = {
        currentStreak,
        bestStreak,
        // The "%" already lives in a <small> next to the span — appending
        // another one here rendered "47%%".
        completionRate: stats.rate,
        activeHabits: state.habits.length,
        trackedDays: getTrackedDays(),
    };

    Object.entries(values).forEach(([key, value]) => {
        const elements = $$(`[data-stat="${key}"]`);

        elements.forEach((element) => {
            element.textContent = value;
        });
    });
}

/* =========================================================
   HABIT TRACKER
========================================================= */

function renderHabitTracker() {
    const container = $("[data-habit-tracker]");

    if (!container) return;

    const year = state.currentDate.getFullYear();

    const month = state.currentDate.getMonth();

    const totalDays = daysInMonth(year, month);

    const fragment = document.createDocumentFragment();

    const table = createElement("div", "habit-grid");

    const header = createElement("div", "habit-grid-header");

    const habitHeader = createElement("div", "habit-header-name");

    habitHeader.textContent = "Habit";

    header.appendChild(habitHeader);

    for (let day = 1; day <= totalDays; day++) {
        const date = new Date(year, month, day);

        const cell = createElement("div", "day-header");

        if (isSameDay(date, new Date())) {
            cell.classList.add("today");
        }

        const weekday = new Intl.DateTimeFormat(undefined, {
            weekday: "short",
        }).format(date);

        cell.innerHTML = `
            <span>${escapeHTML(weekday)}</span>
            <strong>${day}</strong>
        `;

        header.appendChild(cell);
    }

    table.appendChild(header);

    state.habits.forEach((habit) => {
        const row = createElement("div", "habit-row");

        const info = createElement("div", "habit-row-info");

        const weekly = logic.getWeeklyTargetProgress(
            habit,
            state.history,
            startOfWeek(new Date()),
            new Date(),
        );

        info.innerHTML = `
            <span class="habit-icon">
                ${escapeHTML(habit.icon)}
            </span>
            <span class="habit-name">
                ${escapeHTML(habit.name)}
            </span>
            <span class="habit-category">
                ${escapeHTML(habit.category)}
            </span>
            <span class="weekly-target-badge ${
                weekly.onTrack ? "on-track" : ""
            }" title="${weekly.completed}/${weekly.target} check-ins this week">
                ${weekly.completed}/${weekly.target}
            </span>

            <button
                type="button"
                class="habit-edit-btn"
                data-action="edit-habit"
                data-id="${escapeHTML(habit.id)}"
                aria-label="Edit ${escapeHTML(habit.name)}"
                title="Edit ${escapeHTML(habit.name)}"
            >
                ✎
            </button>
        `;

        row.appendChild(info);

        for (let day = 1; day <= totalDays; day++) {
            const date = new Date(year, month, day);

            const key = dateKey(date);

            const completed = Boolean(
                state.history[key] && state.history[key][habit.id],
            );

            const button = createElement("button", "habit-day");

            button.type = "button";

            button.dataset.action = "toggle-day";

            button.dataset.habitId = habit.id;

            button.dataset.date = key;

            button.setAttribute(
                "aria-label",
                `${habit.name} on ${formatDate(date)}: ${
                    completed ? "completed" : "not completed"
                }`,
            );

            if (isSameDay(date, new Date())) {
                button.classList.add("today");
            }

            if (completed) {
                button.classList.add("completed");

                button.innerHTML = "✓";
            } else {
                button.innerHTML = "○";
            }

            row.appendChild(button);
        }

        table.appendChild(row);
    });

    fragment.appendChild(table);

    container.replaceChildren(fragment);
}

/* =========================================================
   CALENDAR PAGE
========================================================= */

function renderCalendarPage() {
    const container = $("[data-calendar-page]");

    if (!container) return;

    renderCalendarGrid(container);
    renderHeatmap();
}

/**
 * GitHub-style contribution heatmap: last 26 weeks (182 days) of
 * check-in counts, binned into 5 intensity levels.
 */
function renderHeatmap() {
    const container = $("#contributionHeatmap");
    if (!container) return;

    const today = startOfDay(new Date());
    const weekStart = startOfWeek(today);
    // Last 26 weeks INCLUDING the current one: the grid starts exactly
    // 25 weeks before this week's start, so every column is a full,
    // weekday-aligned week and today always falls inside the grid.
    const start = addDays(weekStart, -25 * 7);

    const counts = [];
    let total = 0;

    for (let i = 0; i < 26 * 7; i++) {
        const date = addDays(start, i);
        const key = dateKey(date);
        const future = key > dateKey(today);
        const count = future ? -1 : countCompletedOnDate(key);
        if (!future) total += count;
        counts.push({ date, key, count, future });
    }

    const nonFuture = counts.filter((d) => !d.future).map((d) => d.count);
    const max = nonFuture.length ? Math.max(...nonFuture) : 0;

    const level = (count) => {
        if (count <= 0) return 0;
        if (max <= 1) return 4;
        const ratio = count / max;
        if (ratio <= 0.25) return 1;
        if (ratio <= 0.5) return 2;
        if (ratio <= 0.75) return 3;
        return 4;
    };

    container.replaceChildren();

    // 26 columns (weeks) × 7 rows (days), rendered column-major.
    for (let week = 0; week < 26; week++) {
        const column = createElement("div", "heatmap-week");

        for (let day = 0; day < 7; day++) {
            const entry = counts[week * 7 + day];
            const cell = createElement("i", "heatmap-cell");

            if (entry.future) {
                cell.classList.add("level-0", "future");
            } else {
                cell.classList.add(`level-${level(entry.count)}`);
            }

            cell.title = entry.future
                ? ""
                : `${entry.key}: ${entry.count} check-in${entry.count === 1 ? "" : "s"}`;

            column.appendChild(cell);
        }

        container.appendChild(column);
    }

    const totalEl = $("#heatmapTotal");
    if (totalEl) {
        totalEl.textContent = `${total} check-ins`;
    }
}

function renderCalendarGrid(container) {
    const year = state.currentDate.getFullYear();

    const month = state.currentDate.getMonth();

    const totalDays = daysInMonth(year, month);

    const firstDay = new Date(year, month, 1);

    const start = startOfWeek(firstDay);

    const grid = createElement("div", "calendar-grid");

    const weekdayNames = getWeekdayNames();

    weekdayNames.forEach((day) => {
        const header = createElement("div", "calendar-weekday");

        header.textContent = day;

        grid.appendChild(header);
    });

    let cursor = start;

    const totalCells =
        Math.ceil((totalDays + getWeekdayOffset(firstDay)) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
        const date = cursor;

        const cell = createElement("div", "calendar-cell");

        if (date.getMonth() !== month) {
            cell.classList.add("other-month");
        }

        if (isSameDay(date, new Date())) {
            cell.classList.add("today");
        }

        const key = dateKey(date);

        const completed = countCompletedOnDate(key);
        const total = state.habits.length;
        const percentage = total ? Math.round((completed / total) * 100) : 0;
        const toggleList = createElement("div", "calendar-habit-toggles");

        cell.innerHTML = `<div class="calendar-cell-heading"><span class="calendar-date">${date.getDate()}</span>${
            state.settings.calendarShowCounts
                ? `<small>${completed}/${total}</small>`
                : ""
        }</div><div class="calendar-progress"><div class="calendar-progress-fill" style="width:${percentage}%"></div></div>`;

        state.habits.forEach((habit) => {
            const isCompleted = Boolean(state.history[key]?.[habit.id]);
            const toggle = createElement(
                "button",
                `calendar-habit-toggle${isCompleted ? " completed" : ""}`,
            );
            toggle.type = "button";
            toggle.dataset.action = "toggle-day";
            toggle.dataset.habitId = habit.id;
            toggle.dataset.date = key;
            toggle.setAttribute(
                "aria-label",
                `Toggle ${habit.name} for ${formatDate(date)}`,
            );
            toggle.title = habit.name;
            toggle.textContent = state.settings.calendarShowTicks
                ? isCompleted
                    ? "✓"
                    : "○"
                : habit.icon;
            toggleList.appendChild(toggle);
        });

        if (state.settings.calendarShowStreaks) {
            const streak = calculateStreakEndingOn(date);
            const streakLabel = createElement("small", "calendar-streak");
            streakLabel.textContent = streak
                ? `${streak} day streak`
                : "No streak";
            cell.appendChild(streakLabel);
        }

        cell.appendChild(toggleList);

        grid.appendChild(cell);

        cursor = addDays(cursor, 1);
    }

    container.replaceChildren(grid);
}

function calculateStreakEndingOn(date) {
    let streak = 0;
    let cursor = startOfDay(date);
    while (hasAnyCompletion(dateKey(cursor))) {
        streak++;
        cursor = addDays(cursor, -1);
    }
    return streak;
}

function getWeekdayOffset(date) {
    const day = date.getDay();

    if (state.settings.weekStart === "sunday") {
        return day;
    }

    return day === 0 ? 6 : day - 1;
}

function getWeekdayNames() {
    const monday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const sunday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    return state.settings.weekStart === "sunday" ? sunday : monday;
}

function countCompletedOnDate(key) {
    return logic.countCompletedOnDate(state.history, state.habits, key);
}

function changeMonth(amount) {
    state.currentDate = new Date(
        state.currentDate.getFullYear(),
        state.currentDate.getMonth() + amount,
        1,
    );

    renderApp();
}

/* =========================================================
   HABIT COMPLETION
========================================================= */

function toggleHabitCompletion(habitId, key) {
    const habit = state.habits.find((item) => item.id === habitId);

    if (!habit) return;

    // Guard: future dates can never be checked off.
    if (key > dateKey(new Date())) {
        showToast("You can't check off a future date.");
        return;
    }

    if (!state.history[key]) {
        state.history[key] = {};
    }

    const newValue = !state.history[key][habitId];

    state.history[key][habitId] = newValue;

    saveHistory();

    if (newValue) {
        showCompletionFeedback(habit.name, habitId, key);
    }

    renderApp();
}

function showCompletionFeedback(habitName, habitId = null, key = null) {
    const container = $("#toastContainer") || document.body;

    container.querySelectorAll(".toast").forEach((toast) => toast.remove());

    const toast = createElement("div", "toast success");

    const icon = createElement("span", "toast-icon", { "aria-hidden": "true" });
    icon.textContent = "✓";

    const message = createElement("span");
    message.textContent = `${habitName} completed`;

    toast.append(icon, message);

    // Undo affordance — lets a stray tap be reversed immediately.
    if (habitId && key) {
        const undo = createElement("button", "toast-action", {
            type: "button",
        });
        undo.textContent = "Undo";
        undo.addEventListener("click", () => {
            if (state.history[key]) {
                state.history[key][habitId] = false;
                saveHistory();
                renderApp();
            }
            toast.remove();
        });
        toast.appendChild(undo);
    }

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("removing");
        setTimeout(() => toast.remove(), 200);
    }, 5000);
}

/* =========================================================
   TODAY OVERVIEW
========================================================= */

function renderTodayOverview() {
    const container = $("[data-today-overview]");

    if (!container) return;

    const today = dateKey(new Date());

    const completed = countCompletedOnDate(today);

    const total = state.habits.length;

    const percentage = total ? Math.round((completed / total) * 100) : 0;

    const progress = $("[data-today-progress]");

    if (progress) {
        progress.style.width = `${percentage}%`;
    }

    // Note: the count display is driven by #todayCompletedCount and
    // #todayTotalCount below.
    const completedCount = $("#todayCompletedCount");
    const totalCount = $("#todayTotalCount");
    if (completedCount) completedCount.textContent = completed;
    if (totalCount) totalCount.textContent = total;

    const list = $("[data-today-list]");

    if (!list) return;

    list.replaceChildren();

    state.habits.forEach((habit) => {
        const completed = Boolean(
            state.history[today] && state.history[today][habit.id],
        );

        const item = createElement("div", "today-habit");

        const weekly = logic.getWeeklyTargetProgress(
            habit,
            state.history,
            startOfWeek(new Date()),
            new Date(),
        );

        const targetBadge =
            habit.target > 1 || habit.frequency === "weekly"
                ? `<span class="weekly-target-badge ${
                      weekly.onTrack ? "on-track" : ""
                  }" title="${weekly.completed}/${weekly.target} check-ins this week">${
                      weekly.completed
                  }/${weekly.target}</span>`
                : "";

        item.innerHTML = `
            <div class="today-habit-info">
                <span class="habit-icon">
                    ${escapeHTML(habit.icon)}
                </span>
                <span>
                    ${escapeHTML(habit.name)}
                </span>
                ${targetBadge}
            </div>

            <button
                type="button"
                class="habit-edit-btn today-edit"
                data-action="edit-habit"
                data-id="${escapeHTML(habit.id)}"
                aria-label="Edit ${escapeHTML(habit.name)}"
                title="Edit ${escapeHTML(habit.name)}"
            >
                ✎
            </button>

            <button
                type="button"
                class="today-toggle ${completed ? "completed" : ""}"
                data-action="toggle-day"
                data-habit-id="${escapeHTML(habit.id)}"
                data-date="${today}"
                aria-label="Toggle ${escapeHTML(habit.name)}"
            >
                ${completed ? "✓" : "○"}
            </button>
        `;

        list.appendChild(item);
    });
}

/* =========================================================
   WEEKLY SUMMARY
========================================================= */

function renderWeeklySummary() {
    const { completed, total, percentage, best } = logic.getWeeklySummary(
        state.habits,
        state.history,
        startOfWeek(new Date()),
        new Date(),
    );

    // Note: the "completed / total" display is driven by the id-based
    // #weeklyCompleted / #weeklyPossible elements below.
    const weeklyCompleted = $("#weeklyCompleted");
    const weeklyPossible = $("#weeklyPossible");
    if (weeklyCompleted) weeklyCompleted.textContent = completed;
    if (weeklyPossible) weeklyPossible.textContent = total;

    const rateElement = $("[data-week-rate]");

    if (rateElement) {
        rateElement.textContent = `${percentage}%`;
    }

    const weeklyProgress = $("#weeklyProgressBar");
    if (weeklyProgress) weeklyProgress.style.width = `${percentage}%`;

    const bestElement = $("[data-week-best]");

    if (bestElement) {
        bestElement.textContent = best
            ? new Intl.DateTimeFormat(undefined, {
                  weekday: "long",
              }).format(best.date)
            : "—";
    }
}

/* =========================================================
   HABIT MODAL
========================================================= */

function setupModalEvents() {
    const habitForm = $("#habit-form");

    if (habitForm) {
        habitForm.addEventListener("submit", handleHabitSubmit);
    }

    const goalForm = $("#goal-form");

    if (goalForm) {
        goalForm.addEventListener("submit", handleGoalSubmit);
    }
}

function openHabitModal(habitId = null) {
    const modal = $("#habit-modal");

    const form = $("#habit-form");

    if (!modal || !form) return;

    state.editingHabitId = habitId;

    const habit = habitId
        ? state.habits.find((item) => item.id === habitId)
        : null;

    const title = $("[data-habit-modal-title]");

    if (title) {
        title.textContent = habit ? "Edit Habit" : "Add Habit";
    }

    const deleteButton = $("#deleteHabitBtn");
    if (deleteButton) {
        deleteButton.hidden = !habit;
    }

    const name = $("#habit-name");

    const icon = $("#habit-icon");

    const category = $("#habit-category");

    const target = $("#habit-target");

    if (name) {
        name.value = habit?.name || "";
    }

    if (icon) {
        icon.value = habit?.icon || "⭐";
    }

    if (category) {
        category.value = habit?.category || "Personal";
    }

    if (target) {
        target.value =
            habit?.frequency === "daily" ? "daily" : String(habit?.target || 7);
    }

    populateIconPicker();

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("open");

    setTimeout(() => name?.focus(), 100);
}

function populateIconPicker() {
    const list = $("#iconChoices");

    if (!list) return;

    list.replaceChildren();

    ICONS.forEach((icon) => {
        const option = createElement("option");
        option.value = icon;
        list.appendChild(option);
    });
}

function handleHabitSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;

    const name = $("#habit-name")?.value.trim();

    const icon = $("#habit-icon")?.value || "⭐";

    const category = $("#habit-category")?.value || "Other";

    const targetValue = $("#habit-target")?.value || "daily";
    const frequency = targetValue === "daily" ? "daily" : "weekly";
    const target =
        frequency === "daily" ? 7 : Math.max(1, Number(targetValue) || 1);

    if (!name) {
        showToast("Please enter a habit name.");
        return;
    }

    if (state.editingHabitId) {
        const habit = state.habits.find(
            (item) => item.id === state.editingHabitId,
        );

        if (habit) {
            habit.name = name;
            habit.icon = icon;
            habit.category = category;
            habit.target = target;
            habit.frequency = frequency;
        }
    } else {
        state.habits.push({
            id: createId("habit"),
            name,
            icon,
            category,
            target,
            frequency,
            createdAt: Date.now(),
        });
    }

    saveHabits();

    closeAllModals();
    form.reset();

    renderApp();
}

async function deleteHabit(habitId) {
    const habit = state.habits.find((item) => item.id === habitId);

    if (!habit) return;

    if (state.settings.confirmBeforeDeleting !== false) {
        const confirmed = await showConfirm({
            title: "Delete habit?",
            message: `Delete "${habit.name}"? Historical completion data will also be removed for this habit.`,
            confirmLabel: "Delete",
        });

        if (!confirmed) return;
    }

    state.habits = state.habits.filter((item) => item.id !== habitId);

    Object.keys(state.history).forEach((date) => {
        delete state.history[date][habitId];

        if (Object.keys(state.history[date]).length === 0) {
            delete state.history[date];
        }
    });

    saveHabits();
    saveHistory();

    closeAllModals();
    renderApp();
}

/* =========================================================
   GOALS
========================================================= */

function openGoalModal(goalId = null) {
    const modal = $("#goal-modal");

    const form = $("#goal-form");

    if (!modal || !form) return;

    state.editingGoalId = goalId;

    const goal = goalId ? state.goals.find((item) => item.id === goalId) : null;

    const title = $("[data-goal-modal-title]");

    if (title) {
        title.textContent = goal ? "Edit Goal" : "Add Goal";
    }

    const deleteButton = $("#deleteGoalBtn");
    if (deleteButton) {
        deleteButton.hidden = !goal;
    }

    const name = $("#goal-name");

    const target = $("#goal-target");

    const progress = $("#goal-progress");

    if (name) {
        name.value = goal?.name || "";
    }

    if (target) {
        target.value = goal?.target || 100;
    }

    if (progress) {
        progress.value = goal?.progress || 0;
    }

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("open");

    setTimeout(() => name?.focus(), 100);
}

function handleGoalSubmit(event) {
    event.preventDefault();

    const name = $("#goal-name")?.value.trim();

    const target = Math.max(1, Number($("#goal-target")?.value) || 1);

    const progress = Math.min(
        target,
        Math.max(0, Number($("#goal-progress")?.value) || 0),
    );

    if (!name) {
        showToast("Please enter a goal name.");
        return;
    }

    if (state.editingGoalId) {
        const goal = state.goals.find(
            (item) => item.id === state.editingGoalId,
        );

        if (goal) {
            goal.name = name;
            goal.target = target;
            goal.progress = progress;
            goal.completed = progress >= target;
        }
    } else {
        state.goals.push({
            id: createId("goal"),
            name,
            target,
            progress,
            completed: progress >= target,
            createdAt: Date.now(),
        });
    }

    saveGoals();

    closeAllModals();

    renderGoals();
}

function renderGoals() {
    const container = $("[data-goals-list]");

    if (!container) return;

    const completedGoals = state.goals.filter((goal) => goal.completed).length;
    const activeGoals = state.goals.length - completedGoals;
    const averageProgress = state.goals.length
        ? Math.round(
              state.goals.reduce(
                  (sum, goal) => sum + (goal.progress / goal.target) * 100,
                  0,
              ) / state.goals.length,
          )
        : 0;
    const goalSummary = [
        ["#activeGoalsCount", activeGoals],
        ["#completedGoalsCount", completedGoals],
        ["#averageGoalProgress", averageProgress],
    ];
    goalSummary.forEach(([selector, value]) => {
        const element = $(selector);
        if (element) element.textContent = value;
    });

    container.replaceChildren();

    const emptyState = $("#goalsEmptyState");

    if (!state.goals.length) {
        // Reuse the static empty-state block instead of cloning a second one.
        if (emptyState) emptyState.hidden = false;
        return;
    }

    if (emptyState) emptyState.hidden = true;

    state.goals.forEach((goal) => {
        const percentage = Math.min(
            100,
            Math.round((goal.progress / goal.target) * 100),
        );

        const card = createElement(
            "article",
            `goal-card ${goal.completed ? "completed" : ""}`,
        );

        card.innerHTML = `
            <div class="goal-card-top">
                <div>
                    <h3>
                        ${escapeHTML(goal.name)}
                    </h3>
                    <span>
                        ${
                            goal.completed
                                ? "Completed"
                                : `${percentage}% complete`
                        }
                    </span>
                </div>

                <div class="goal-actions">
                    <button
                        type="button"
                        data-action="edit-goal"
                        data-id="${escapeHTML(goal.id)}"
                        aria-label="Edit goal"
                    >
                        ✎
                    </button>

                    <button
                        type="button"
                        data-action="delete-goal"
                        data-id="${escapeHTML(goal.id)}"
                        aria-label="Delete goal"
                    >
                        ×
                    </button>
                </div>
            </div>

            <div class="goal-progress">
                <div
                    class="goal-progress-fill"
                    style="width:${percentage}%"
                ></div>
            </div>

            <div class="goal-bottom">
                <strong>
                    ${goal.progress}
                </strong>
                <span>
                    / ${goal.target}
                </span>

                <div class="goal-stepper">
                    <button
                        type="button"
                        data-action="goal-decrease"
                        data-id="${escapeHTML(goal.id)}"
                        aria-label="Decrease goal progress"
                    >
                        −
                    </button>

                    <button
                        type="button"
                        data-action="goal-increase"
                        data-id="${escapeHTML(goal.id)}"
                        aria-label="Increase goal progress"
                    >
                        +
                    </button>
                </div>

                <button
                    type="button"
                    class="goal-complete-button"
                    data-action="toggle-goal"
                    data-id="${escapeHTML(goal.id)}"
                >
                    ${goal.completed ? "Completed ✓" : "Mark complete"}
                </button>
            </div>
        `;

        container.appendChild(card);
    });
}

function changeGoalProgress(goalId, amount) {
    const goal = state.goals.find((item) => item.id === goalId);

    if (!goal) return;

    goal.progress = Math.max(0, Math.min(goal.target, goal.progress + amount));

    goal.completed = goal.progress >= goal.target;

    saveGoals();

    closeAllModals();
    renderGoals();
}

function toggleGoalCompletion(goalId) {
    const goal = state.goals.find((item) => item.id === goalId);

    if (!goal) return;

    goal.completed = !goal.completed;

    if (goal.completed) {
        goal.progress = goal.target;
    }

    saveGoals();

    renderGoals();
}

async function deleteGoal(goalId) {
    const goal = state.goals.find((item) => item.id === goalId);

    if (!goal) return;

    if (state.settings.confirmBeforeDeleting !== false) {
        const confirmed = await showConfirm({
            title: "Delete goal?",
            message: `Delete "${goal.name}"?`,
            confirmLabel: "Delete",
        });

        if (!confirmed) return;
    }

    state.goals = state.goals.filter((item) => item.id !== goalId);

    saveGoals();

    renderGoals();
}

/* =========================================================
   STATISTICS PAGE
========================================================= */

function renderStatistics() {
    const stats = getCompletionStats();

    const elements = {
        overall: stats.rate,
        current: calculateCurrentStreak(),
        best: calculateBestStreak(),
        completed: stats.completed,
        tracked: getTrackedDays(),
    };

    Object.entries(elements).forEach(([key, value]) => {
        const element = $(`[data-stat-page="${key}"]`);

        if (element) {
            // "overall" sits next to a <small>%</small> in the markup.
            element.textContent = value;
        }
    });

    renderHabitPerformance();
    updateCharts();
}

function renderHabitPerformance() {
    const container = $("[data-habit-performance]");

    if (!container) return;

    container.replaceChildren();

    if (!state.habits.length) {
        return;
    }

    const todayKey = dateKey(new Date());

    const performance = state.habits.map((habit) => {
        let completed = 0;
        let total = 0;

        const createdKey = habit.createdAt
            ? dateKey(new Date(habit.createdAt))
            : null;

        Object.keys(state.history).forEach((date) => {
            if (date > todayKey) return;
            if (createdKey && date < createdKey) return;

            total++;

            if (state.history[date][habit.id]) {
                completed++;
            }
        });

        // Target-aware status: is this habit keeping up with its
        // weekly check-in target ("X times this week")?
        const weekly = logic.getWeeklyTargetProgress(
            habit,
            state.history,
            startOfWeek(new Date()),
            new Date(),
        );

        return {
            habit,
            completed,
            total,
            weekly,
            rate: total ? Math.round((completed / total) * 100) : 0,
        };
    });

    performance.sort((a, b) => b.rate - a.rate);

    performance.forEach((item) => {
        const row = createElement("div", "performance-row");

        row.innerHTML = `
            <div class="performance-name">
                <span class="habit-icon">
                    ${escapeHTML(item.habit.icon)}
                </span>

                <span>
                    ${escapeHTML(item.habit.name)}
                </span>
            </div>

            <div class="performance-bar">
                <div
                    style="width:${item.rate}%"
                ></div>
            </div>

            <span
                class="performance-status ${
                    item.weekly.onTrack ? "on-track" : "behind"
                }"
                title="${item.weekly.completed}/${
                    item.weekly.target
                } check-ins this week"
            >${item.weekly.onTrack ? "on track" : "behind"}</span>

            <strong>
                ${item.rate}%
            </strong>
        `;

        container.appendChild(row);
    });

    const best = performance[0];

    const worst = performance[performance.length - 1];

    const bestElement = $("[data-best-habit]");

    if (bestElement && best) {
        bestElement.textContent = best.habit.name;
    }

    const worstElement = $("[data-lowest-habit]");

    if (worstElement && worst) {
        worstElement.textContent = worst.habit.name;
    }
}

/* =========================================================
   CHARTS
========================================================= */

function updateCharts() {
    if (typeof Chart === "undefined") {
        return;
    }

    createDailyChart();
    createWeeklyChart();
    createMonthlyChart();
}

function destroyChart(name) {
    if (state.charts[name]) {
        state.charts[name].destroy();
        state.charts[name] = null;
    }
}

function createDailyChart() {
    const canvas = $("#daily-completion-chart");

    if (!canvas) return;

    destroyChart("daily");

    const today = startOfDay(new Date());

    const labels = [];
    const values = [];

    // Panel is labelled "Last 30 days" — render 30 points, not 7.
    for (let i = 29; i >= 0; i--) {
        const date = addDays(today, -i);

        labels.push(
            new Intl.DateTimeFormat(undefined, {
                month: "short",
                day: "numeric",
            }).format(date),
        );

        values.push(getDailyCompletionRate(date));
    }

    state.charts.daily = new Chart(canvas.getContext("2d"), {
        type: "line",
        data: {
            labels,
            datasets: [
                {
                    label: "Completion",
                    data: values,
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 3,
                },
            ],
        },
        options: chartOptions(),
    });
}

function createWeeklyChart() {
    const canvas = $("#weekly-completion-chart");

    if (!canvas) return;

    destroyChart("weekly");

    const labels = [];
    const values = [];

    const currentWeek = startOfWeek(new Date());

    for (let i = 7; i >= 0; i--) {
        const start = addDays(currentWeek, -i * 7);

        labels.push(
            new Intl.DateTimeFormat(undefined, {
                month: "short",
                day: "numeric",
            }).format(start),
        );

        values.push(getWeeklyCompletionRate(start));
    }

    state.charts.weekly = new Chart(canvas.getContext("2d"), {
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    label: "Completion",
                    data: values,
                    borderRadius: 8,
                },
            ],
        },
        options: chartOptions(),
    });
}

function createMonthlyChart() {
    const canvas = $("#monthly-completion-chart");

    if (!canvas) return;

    destroyChart("monthly");

    const labels = [];
    const values = [];

    const year = state.currentDate.getFullYear();

    for (let i = 11; i >= 0; i--) {
        const date = new Date(year, state.currentDate.getMonth() - i, 1);

        labels.push(
            new Intl.DateTimeFormat(undefined, {
                month: "short",
            }).format(date),
        );

        values.push(getMonthlyCompletionRate(date));
    }

    state.charts.monthly = new Chart(canvas.getContext("2d"), {
        type: "line",
        data: {
            labels,
            datasets: [
                {
                    label: "Completion",
                    data: values,
                    borderWidth: 2,
                    tension: 0.35,
                },
            ],
        },
        options: chartOptions(),
    });
}

function chartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: state.settings.animations
            ? {
                  duration: 500,
              }
            : false,
        plugins: {
            legend: {
                display: false,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                ticks: {
                    callback: (value) => `${value}%`,
                },
                // Chart.js v4: grid.drawBorder was removed — use border.
                border: {
                    display: false,
                },
                grid: {
                    color: "rgba(128, 128, 128, 0.12)",
                },
            },
            x: {
                border: {
                    display: false,
                },
                grid: {
                    display: false,
                },
            },
        },
    };
}

function getDailyCompletionRate(date) {
    const key = dateKey(date);

    return calculateRateForDates([key]);
}

function getWeeklyCompletionRate(start) {
    const dates = [];

    for (let i = 0; i < 7; i++) {
        dates.push(dateKey(addDays(start, i)));
    }

    return calculateRateForDates(dates);
}

function getMonthlyCompletionRate(date) {
    const total = daysInMonth(date.getFullYear(), date.getMonth());

    const dates = [];

    for (let i = 1; i <= total; i++) {
        dates.push(dateKey(new Date(date.getFullYear(), date.getMonth(), i)));
    }

    return calculateRateForDates(dates);
}

function calculateRateForDates(dates) {
    return logic.calculateRateForDates(
        state.habits,
        state.history,
        dates,
        new Date(),
    );
}

/* =========================================================
   SETTINGS
========================================================= */

function setupSettingsEvents() {
    document.addEventListener("change", (event) => {
        const element = event.target;

        if (element.matches("[data-setting]")) {
            updateSetting(
                element.dataset.setting,
                element.type === "checkbox" ? element.checked : element.value,
            );
        }
    });

    document.addEventListener("input", (event) => {
        const element = event.target;

        if (element.matches("[data-setting='accent']")) {
            updateSetting("accent", element.value);
        }
    });

    $$("#themeSelector [data-theme-value]").forEach((button) => {
        button.addEventListener("click", () => {
            updateSetting("theme", button.dataset.themeValue);
        });
    });

    const accentValues = {
        blue: "#4f6df5",
        purple: "#8667d9",
        green: "#26a269",
        orange: "#e99142",
        pink: "#d65d9d",
    };

    $$("#accentPicker [data-accent]").forEach((button) => {
        button.addEventListener("click", () => {
            const accent = accentValues[button.dataset.accent];
            if (accent) updateSetting("accent", accent);
        });
    });

    $("#themeQuickToggle")?.addEventListener("click", () => {
        const themes = ["light", "dark", "amoled"];
        const currentIndex = themes.indexOf(state.settings.theme);
        updateSetting("theme", themes[(currentIndex + 1) % themes.length]);
    });

    $("#sidebarCollapseBtn")?.addEventListener("click", () => {
        document.body.classList.toggle("sidebar-collapsed");
    });
}

function renderSettings() {
    const settings = state.settings;

    const controls = $$("[data-setting]");

    controls.forEach((control) => {
        const key = control.dataset.setting;

        if (!(key in settings)) {
            return;
        }

        if (control.type === "checkbox") {
            control.checked = Boolean(settings[key]);
        } else {
            control.value = settings[key];
        }
    });

    const habitCount = $("[data-setting-habit-count]");

    if (habitCount) {
        habitCount.textContent = state.habits.length;
    }

    const trackedDays = $("[data-setting-tracked-days]");

    if (trackedDays) {
        trackedDays.textContent = getTrackedDays();
    }

    const currentTheme = $("[data-setting-theme]");

    if (currentTheme) {
        currentTheme.textContent = settings.theme;
    }

    const version = $("[data-app-version]");

    if (version) {
        version.textContent = APP_VERSION;
    }

    renderThemeState();
    renderCustomSettings();
}

function renderCustomSettings() {
    const container = $("#settingsCustomization");
    if (!container) return;

    const settings = state.settings;
    const profile = settings.profile;
    const switchControl = (label, description, key, checked) => `
        <div class="setting-row"><div class="setting-info"><strong>${label}</strong><span>${description}</span></div><label class="switch"><input type="checkbox" data-setting="${key}" ${checked ? "checked" : ""}><span class="switch-slider"></span></label></div>`;
    const dashboardControls = Object.entries({
        currentStreak: "Current streak",
        bestStreak: "Best streak",
        completionRate: "Completion rate",
        activeHabits: "Active habits",
        daysTracked: "Days tracked",
        dailyProgress: "Daily progress",
        habitTracker: "Habit tracker",
        dailyReminder: "Daily reminder",
        weeklySummary: "Weekly summary",
        quickActions: "Quick actions",
    })
        .map(([key, label]) =>
            switchControl(
                label,
                "Show this section on the dashboard.",
                `dashboard.${key}`,
                settings.dashboardSections[key],
            ),
        )
        .join("");

    container.innerHTML = `
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">◉</div><div><h2>Profile</h2><p>Personalize the workspace shown in your sidebar and greeting.</p></div></div><div class="settings-options">
            <div class="form-grid"><div class="form-field"><label for="profileNameSetting">Profile name</label><input id="profileNameSetting" value="${escapeHTML(profile.name)}" maxlength="60"></div><div class="form-field"><label for="profileUsernameSetting">Username</label><input id="profileUsernameSetting" value="${escapeHTML(profile.username)}" maxlength="40"></div><div class="form-field form-field-full"><label for="profileBioSetting">Bio</label><input id="profileBioSetting" value="${escapeHTML(profile.bio)}" maxlength="120"></div><div class="form-field"><label for="profileAvatarSetting">Profile icon</label><input id="profileAvatarSetting" value="${escapeHTML(profile.avatar)}" maxlength="4"></div><div class="form-field"><label for="profileColorSetting">Profile color</label><input id="profileColorSetting" type="color" value="${escapeHTML(profile.color)}"></div></div><div class="settings-save-row"><button type="button" class="button button-primary" data-action="save-profile">Save profile</button></div>
        </div></section>
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">✦</div><div><h2>Advanced appearance</h2><p>Fine-tune the interface without changing your data.</p></div></div><div class="settings-options">
            <div class="setting-row"><div class="setting-info"><strong>Theme</strong><span>Follow your preference or the device setting.</span></div><select class="setting-select" data-setting="theme"><option value="light">Light</option><option value="dark">Dark</option><option value="amoled">AMOLED</option><option value="system">System</option></select></div>
            <div class="setting-row"><div class="setting-info"><strong>Custom accent</strong><span>Overrides the selected accent swatch.</span></div><input type="color" data-setting="accent" value="${escapeHTML(settings.accent)}"></div>
            <div class="setting-row"><div class="setting-info"><strong>Card border radius</strong><span>Adjust the softness of cards and panels.</span></div><select class="setting-select" data-setting="cardRadius"><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></div>
            <div class="setting-row"><div class="setting-info"><strong>Shadow intensity</strong><span>Control depth across cards.</span></div><select class="setting-select" data-setting="shadowIntensity"><option value="none">None</option><option value="soft">Soft</option><option value="medium">Medium</option><option value="strong">Strong</option></select></div>
            <div class="setting-row"><div class="setting-info"><strong>Dashboard density</strong><span>Choose comfortable or compact spacing.</span></div><select class="setting-select" data-setting="dashboardDensity"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div>
        </div></section>
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">▣</div><div><h2>Calendar</h2><p>Choose the amount of detail shown in the completion calendar.</p></div></div><div class="settings-options">
            ${switchControl("Show completion ticks", "Show checks and empty circles for every habit.", "calendarShowTicks", settings.calendarShowTicks)}
            ${switchControl("Show completion counts", "Show the completed-habit count for each date.", "calendarShowCounts", settings.calendarShowCounts)}
            ${switchControl("Show streak information", "Show each date's ending streak.", "calendarShowStreaks", settings.calendarShowStreaks)}
        </div></section>
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">⚙</div><div><h2>Behavior</h2><p>Control startup, confirmation, and saving behavior.</p></div></div><div class="settings-options">
            <div class="setting-row"><div class="setting-info"><strong>Today button behavior</strong><span>Choose its destination.</span></div><select class="setting-select" data-setting="todayBehavior"><option value="current-month">Go to today's date</option><option value="dashboard">Go to today's dashboard</option><option value="calendar">Go to today's calendar</option></select></div>
            ${switchControl("Auto-save tracker changes", "Save habit, history, and goal changes immediately.", "autoSave", settings.autoSave)}
            ${switchControl("Confirm before deleting", "Ask before removing habits or goals.", "confirmBeforeDeleting", settings.confirmBeforeDeleting)}
            ${switchControl("Remember last opened page", "Restore the previous page after refresh.", "rememberLastPage", settings.rememberLastPage)}
            ${switchControl("Open dashboard on startup", "Start on Dashboard when no page is remembered.", "openDashboardOnStartup", settings.openDashboardOnStartup)}
            ${switchControl("Sidebar collapsed by default", "Start with a compact desktop sidebar.", "sidebarCollapsedByDefault", settings.sidebarCollapsedByDefault)}
            <div class="settings-save-row"><button type="button" class="button button-secondary" data-action="save-data">Save tracker data now</button></div>
        </div></section>
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">◌</div><div><h2>Notifications</h2><p>Preferences are saved locally; browser notifications are not requested or sent.</p></div></div><div class="settings-options">
            ${switchControl("Daily reminder", "Keep a daily reminder preference.", "dailyReminder", settings.dailyReminder)}
            <div class="setting-row"><div class="setting-info"><strong>Reminder time</strong><span>Saved for a future notification integration.</span></div><input type="time" data-setting="reminderTime" value="${escapeHTML(settings.reminderTime)}"></div>
            ${switchControl("Streak reminder", "Save a streak-reminder preference.", "streakReminder", settings.streakReminder)}
            ${switchControl("Goal reminder", "Save a goal-reminder preference.", "goalReminder", settings.goalReminder)}
            ${switchControl("Weekly summary", "Save a weekly-summary preference.", "weeklySummary", settings.weeklySummary)}
        </div></section>
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">▤</div><div><h2>Dashboard</h2><p>Choose which information is visible on your dashboard.</p></div></div><div class="settings-options">${dashboardControls}</div></section>`;

    $$("#settingsCustomization [data-setting]").forEach((control) => {
        const key = control.dataset.setting;
        if (key.startsWith("dashboard."))
            control.checked = Boolean(
                settings.dashboardSections[key.slice(10)],
            );
        else if (control.type === "checkbox")
            control.checked = Boolean(settings[key]);
        else control.value = settings[key];
    });
}

function saveProfile() {
    state.settings.profile = {
        ...state.settings.profile,
        name: $("#profileNameSetting")?.value.trim() || "HabitFlow User",
        username: $("#profileUsernameSetting")?.value.trim() || "",
        bio: $("#profileBioSetting")?.value.trim() || "Personal workspace",
        avatar: $("#profileAvatarSetting")?.value.trim() || "H",
        color: $("#profileColorSetting")?.value || "#4f6df5",
    };
    saveSettings();
    applySettings();
    renderApp();
    showToast("Profile saved.");
}

function updateSetting(key, value) {
    // Nested dashboard-section keys ("dashboard.weeklySummary") are not
    // top-level settings keys — route them into settings.dashboardSections.
    if (key.startsWith("dashboard.")) {
        const section = key.slice("dashboard.".length);
        if (
            state.settings.dashboardSections &&
            Object.prototype.hasOwnProperty.call(
                state.settings.dashboardSections,
                section,
            )
        ) {
            state.settings.dashboardSections[section] = Boolean(value);
            saveSettings();
            renderApp();
        }
        return;
    }

    if (!Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, key)) {
        return;
    }

    state.settings[key] = value;

    saveSettings();
    applySettings();
    renderApp();
}

function hexToRgb(hex) {
    const cleaned = String(hex || "").replace("#", "");
    const full =
        cleaned.length === 3
            ? cleaned
                  .split("")
                  .map((char) => char + char)
                  .join("")
            : cleaned;
    const parsed = parseInt(full, 16);
    if (Number.isNaN(parsed)) return [79, 109, 245];
    return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
}

function shadeColor(hex, percent) {
    const [r, g, b] = hexToRgb(hex);
    const factor = 1 + percent / 100;
    const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));
    return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

function rgbaColor(hex, alpha) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const ACCENT_SWATCHES = {
    blue: "#4f6df5",
    purple: "#8667d9",
    green: "#26a269",
    orange: "#e99142",
    pink: "#d65d9d",
};

function resolveTheme(theme) {
    if (theme === "system") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    }
    return theme === "dark" || theme === "amoled" ? theme : "light";
}

function applySettings() {
    const root = document.documentElement;

    root.dataset.theme = resolveTheme(state.settings.theme);

    const accent = state.settings.accent || DEFAULT_SETTINGS.accent;

    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-hover", shadeColor(accent, -14));
    root.style.setProperty("--accent-soft", rgbaColor(accent, 0.1));
    root.style.setProperty("--accent-border", rgbaColor(accent, 0.22));

    root.dataset.fontSize = state.settings.fontSize || "medium";

    root.dataset.radius = state.settings.cardRadius || "medium";

    root.dataset.shadow = state.settings.shadowIntensity || "medium";

    root.dataset.density = state.settings.dashboardDensity || "comfortable";

    root.classList.toggle("compact-mode", Boolean(state.settings.compactMode));

    root.classList.toggle(
        "reduced-motion",
        Boolean(state.settings.reducedMotion),
    );

    root.classList.toggle("animations-disabled", !state.settings.animations);
}

function renderThemeState() {
    const theme = state.settings.theme;

    $$("#themeSelector [data-theme-value]").forEach((button) => {
        button.classList.toggle("active", button.dataset.themeValue === theme);
    });

    const accent = String(state.settings.accent || "").toLowerCase();

    $$("#accentPicker [data-accent]").forEach((button) => {
        button.classList.toggle(
            "active",
            ACCENT_SWATCHES[button.dataset.accent] === accent,
        );
    });

    const themeLabel = $("#settingsCurrentTheme");
    if (themeLabel) {
        themeLabel.textContent =
            String(theme || "light")
                .charAt(0)
                .toUpperCase() + String(theme || "light").slice(1);
    }
}

const APPEARANCE_KEYS = [
    "theme",
    "accent",
    "customAccent",
    "fontSize",
    "compactMode",
    "animations",
    "reducedMotion",
    "cardRadius",
    "shadowIntensity",
    "dashboardDensity",
];

function resetAppearance() {
    // Only touch appearance keys — the old spread reset wiped profile,
    // behavior and dashboard-section preferences too.
    APPEARANCE_KEYS.forEach((key) => {
        state.settings[key] = DEFAULT_SETTINGS[key];
    });

    saveSettings();
    applySettings();
    renderApp();

    showToast("Appearance settings reset.");
}

/* =========================================================
   QUOTES
========================================================= */

function rotateQuote() {
    const quoteElement = $("[data-quote]");

    if (!quoteElement) return;

    const random = QUOTES[Math.floor(Math.random() * QUOTES.length)];

    quoteElement.classList.add("quote-changing");

    setTimeout(() => {
        quoteElement.textContent = random;

        quoteElement.classList.remove("quote-changing");
    }, 150);
}

function renderQuote() {
    const quote = $("[data-quote]");

    if (quote && !quote.textContent.trim()) {
        quote.textContent = QUOTES[0];
    }
}

/* =========================================================
   DATA EXPORT
========================================================= */

function exportData() {
    const backup = {
        version: APP_VERSION,
        exportedAt: new Date().toISOString(),
        habits: state.habits,
        history: state.history,
        settings: state.settings,
        goals: state.goals,
    };

    const json = JSON.stringify(backup, null, 2);

    const blob = new Blob([json], {
        type: "application/json",
    });

    const url = URL.createObjectURL(blob);

    const link = createElement("a");

    link.href = url;

    link.download = `habitflow-backup-${dateKey(new Date())}.json`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast("Backup exported successfully.");
}

function triggerImport() {
    const input = $("#import-file");

    if (!input) {
        showToast("Import is unavailable in this browser.");
        return;
    }

    // The static #importFileInput exists in index.html; bind the listener
    // exactly once (the old code only bound it when creating a fresh input,
    // so the real one never fired).
    if (!input.dataset.importBound) {
        input.addEventListener("change", handleImport);
        input.dataset.importBound = "1";
    }

    input.value = "";
    input.click();
}

function handleImport(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = async () => {
        try {
            const data = JSON.parse(reader.result);

            if (!data || typeof data !== "object" || Array.isArray(data)) {
                throw new Error("Invalid backup.");
            }

            const hasKnownKey =
                "habits" in data ||
                "history" in data ||
                "settings" in data ||
                "goals" in data;

            if (!hasKnownKey) {
                throw new Error("Unrecognized backup format.");
            }

            const backupMajor = parseInt(
                String(data.version ?? "0").split(".")[0],
                10,
            );

            if (backupMajor > 2) {
                throw new Error(
                    "Backup was created by a newer version of HabitFlow.",
                );
            }

            const confirmed = await showConfirm({
                title: "Import backup?",
                message:
                    "This replaces your current habits, history, goals and settings. This cannot be undone.",
                confirmLabel: "Import",
            });

            if (!confirmed) return;

            if (Array.isArray(data.habits)) {
                state.habits = normalizeHabits(data.habits);
            }

            if (data.history) {
                state.history = normalizeHistory(data.history);
            }

            if (data.settings) {
                state.settings = storage.mergeSettings(data.settings);
            }

            if (Array.isArray(data.goals)) {
                state.goals = normalizeGoals(data.goals);
            }

            saveHabits();
            saveHistory();
            saveSettings();
            saveGoals();

            applySettings();
            renderApp();

            showToast("Backup imported successfully.");
        } catch (error) {
            console.error(error);

            showToast("Unable to import this backup.");
        } finally {
            event.target.value = "";
        }
    };

    reader.readAsText(file);
}

/* =========================================================
   DATA RESET
========================================================= */

async function clearHistory() {
    if (state.settings.confirmBeforeDeleting !== false) {
        const confirmed = await showConfirm({
            title: "Clear history?",
            message:
                "Clear all habit completion history? Your habits and goals will remain.",
            confirmLabel: "Clear",
        });

        if (!confirmed) return;
    }

    state.history = {};

    saveHistory();
    renderApp();

    showToast("Habit history cleared.");
}

async function resetTracker() {
    if (state.settings.confirmBeforeDeleting !== false) {
        const confirmed = await showConfirm({
            title: "Reset HabitFlow?",
            message:
                "This will remove habits, history and goals. Are you absolutely sure?",
            confirmLabel: "Reset everything",
        });

        if (!confirmed) return;
    }

    state.habits = clone(DEFAULT_HABITS);
    state.history = {};
    state.goals = [];

    saveHabits();
    saveHistory();
    saveGoals();

    renderApp();

    showToast("Tracker reset successfully.");
}

/* =========================================================
   MODALS
========================================================= */

function closeAllModals() {
    $$(".modal-backdrop").forEach((modal) => {
        modal.classList.remove("open");
        modal.hidden = true;
        modal.setAttribute("aria-hidden", "true");
    });

    state.editingHabitId = null;

    state.editingGoalId = null;
}

/* =========================================================
   CONFIRM DIALOG (promise-based, uses #confirmModal)
========================================================= */

let pendingConfirm = null;

function showConfirm({
    title = "Are you sure?",
    message = "This action cannot be undone.",
    confirmLabel = "Continue",
} = {}) {
    return new Promise((resolve) => {
        const modal = $("#confirmModal");

        if (!modal) {
            resolve(window.confirm(message));
            return;
        }

        // A second confirm supersedes the first.
        if (pendingConfirm) {
            pendingConfirm(false);
        }

        const titleEl = $("#confirmModalTitle");
        const messageEl = $("#confirmModalMessage");
        const confirmBtn = $("#confirmActionBtn");
        const cancelBtn = $("#cancelConfirmBtn");

        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;
        if (confirmBtn) confirmBtn.textContent = confirmLabel;

        const previousFocus = document.activeElement;

        const settle = (result) => {
            pendingConfirm = null;
            confirmBtn?.removeEventListener("click", onConfirm);
            cancelBtn?.removeEventListener("click", onCancel);
            modal.removeEventListener("click", onBackdrop);
            document.removeEventListener("keydown", onKeyDown, true);
            modal.classList.remove("open");
            modal.hidden = true;
            modal.setAttribute("aria-hidden", "true");
            if (previousFocus && previousFocus.focus) {
                previousFocus.focus();
            }
            resolve(result);
        };

        const onConfirm = () => settle(true);
        const onCancel = () => settle(false);
        const onBackdrop = (event) => {
            if (event.target === modal) settle(false);
        };
        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                settle(false);
            }
            if (event.key === "Tab") {
                // Focus trap between the two dialog buttons.
                event.preventDefault();
                if (document.activeElement === confirmBtn) {
                    cancelBtn?.focus();
                } else {
                    confirmBtn?.focus();
                }
            }
        };

        pendingConfirm = settle;

        confirmBtn?.addEventListener("click", onConfirm);
        cancelBtn?.addEventListener("click", onCancel);
        modal.addEventListener("click", onBackdrop);
        document.addEventListener("keydown", onKeyDown, true);

        modal.hidden = false;
        modal.setAttribute("aria-hidden", "false");
        modal.classList.add("open");
        (confirmBtn || cancelBtn)?.focus();
    });
}

/* =========================================================
   MOBILE SIDEBAR
========================================================= */

function toggleSidebar() {
    const sidebar = $(".sidebar");

    const overlay = $(".sidebar-overlay");

    if (!sidebar) return;

    sidebar.classList.toggle("mobile-open");

    overlay?.classList.toggle("visible");

    const menuBtn = $("#mobileMenuBtn");
    if (menuBtn) {
        menuBtn.setAttribute(
            "aria-expanded",
            String(sidebar.classList.contains("mobile-open")),
        );
    }
}

function closeSidebar() {
    const sidebar = $(".sidebar");

    const overlay = $(".sidebar-overlay");

    sidebar?.classList.remove("mobile-open");

    overlay?.classList.remove("visible");

    const menuBtn = $("#mobileMenuBtn");
    if (menuBtn) {
        menuBtn.setAttribute("aria-expanded", "false");
    }
}

/* =========================================================
   TOAST
========================================================= */

function showToast(message) {
    const container = $("#toastContainer") || document.body;

    container.querySelectorAll(".toast").forEach((toast) => toast.remove());

    const toast = createElement("div", "toast");

    const icon = createElement("span", "toast-icon", { "aria-hidden": "true" });
    icon.textContent = "i";

    const text = createElement("span");
    text.textContent = message;

    toast.append(icon, text);
    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    setTimeout(() => {
        toast.classList.add("removing");

        setTimeout(() => toast.remove(), 200);
    }, 2500);
}

/* =========================================================
   UTILITY
========================================================= */

function createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/* =========================================================
   PUBLIC API
   Useful if existing HTML uses inline handlers.
========================================================= */

window.HabitFlow = {
    state,

    navigate,

    addHabit: openHabitModal,

    toggleHabitCompletion,

    exportData,

    importData: triggerImport,

    addGoal: openGoalModal,

    clearHistory,

    resetTracker,

    render: renderApp,
};
