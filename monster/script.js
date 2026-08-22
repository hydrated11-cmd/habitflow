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
const navigation = runtime;
const bindGlobalEvents = runtime.setupGlobalEvents;

/* =========================================================
   CONFIG
========================================================= */

const APP_VERSION = "2.0.0";

const STORAGE_KEYS = {
    habits: "ht_habits_v1",
    history: "ht_history_v1",
    settings: "ht_settings_v1",
    goals: "ht_goals_v1"
};

const DEFAULT_HABITS = [
    {
        id: "football-training",
        name: "Football Training",
        icon: "⚽",
        category: "Fitness",
        target: 5,
        frequency: "weekly",
        createdAt: Date.now()
    },
    {
        id: "college-study",
        name: "College Study",
        icon: "📚",
        category: "Study",
        target: 5,
        frequency: "weekly",
        createdAt: Date.now()
    },
    {
        id: "backlog-study",
        name: "Backlog Study",
        icon: "📝",
        category: "Study",
        target: 3,
        frequency: "weekly",
        createdAt: Date.now()
    },
    {
        id: "workout",
        name: "Workout",
        icon: "🏋️",
        category: "Fitness",
        target: 4,
        frequency: "weekly",
        createdAt: Date.now()
    },
    {
        id: "drink-water",
        name: "Drink Water",
        icon: "💧",
        category: "Health",
        target: 7,
        frequency: "daily",
        createdAt: Date.now()
    },
    {
        id: "sleep-on-time",
        name: "Sleep on Time",
        icon: "😴",
        category: "Health",
        target: 7,
        frequency: "daily",
        createdAt: Date.now()
    },
    {
        id: "reading",
        name: "Reading",
        icon: "📖",
        category: "Personal",
        target: 4,
        frequency: "weekly",
        createdAt: Date.now()
    },
    {
        id: "meditation",
        name: "Meditation",
        icon: "🧘",
        category: "Personal",
        target: 7,
        frequency: "daily",
        createdAt: Date.now()
    }
];

const DEFAULT_SETTINGS = {
    theme: "light",
    accent: "#6366f1",
    fontSize: "medium",
    compactMode: false,
    animations: true,
    weekStart: "monday",
    reducedMotion: false,
    todayBehavior: "current-month",
    profile: { name: "Tirthraj", username: "", bio: "Personal workspace", avatar: "T", color: "#4f6df5" },
    customAccent: "#6366f1",
    cardRadius: "medium",
    shadowIntensity: "medium",
    dashboardDensity: "comfortable",
    calendarShowTicks: true,
    calendarShowCounts: true,
    calendarShowStreaks: false,
    autoSave: true,
    confirmBeforeDeleting: true,
    rememberLastPage: false,
    openDashboardOnStartup: true,
    sidebarCollapsedByDefault: false,
    dailyReminder: false,
    reminderTime: "09:00",
    streakReminder: false,
    goalReminder: false,
    weeklySummary: false,
    dashboardSections: { currentStreak: true, bestStreak: true, completionRate: true, activeHabits: true, daysTracked: true, dailyProgress: true, habitTracker: true, dailyReminder: true, weeklySummary: true, quickActions: true }
};

const QUOTES = [
    "Consistency beats motivation.",
    "1% better every day.",
    "Don't break the chain.",
    "Small steps, big results.",
    "Progress, not perfection.",
    "Your future self will thank you.",
    "Discipline creates freedom.",
    "Show up. Keep going.",
    "Success is built one day at a time."
];

const CATEGORIES = [
    "Fitness",
    "Study",
    "Health",
    "Personal",
    "Work",
    "Other"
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
    "⭐"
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
    "[data-goal-modal-title]": "#goalModalTitle"
});

const resolveSelector = selector => LEGACY_SELECTOR_MAP[selector] || selector;
const $ = (selector, parent = document) => dom.$(resolveSelector(selector), parent);
const $$ = (selector, parent = document) => dom.$$(resolveSelector(selector), parent);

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
   DATA NORMALIZATION
========================================================= */

function normalizeHabits(habits) {
    if (!Array.isArray(habits)) {
        return clone(DEFAULT_HABITS);
    }

    return habits.map((habit, index) => ({
        id: habit.id || `habit-${Date.now()}-${index}`,
        name: habit.name || "Untitled Habit",
        icon: habit.icon || "⭐",
        category: CATEGORIES.includes(habit.category)
            ? habit.category
            : "Other",
        target: Math.max(
            1,
            Number(habit.target) || 1
        ),
        frequency: habit.frequency === "daily"
            ? "daily"
            : "weekly",
        createdAt: habit.createdAt || Date.now()
    }));
}

function normalizeHistory(history) {
    if (!history || typeof history !== "object") {
        return {};
    }

    const normalized = {};

    Object.entries(history).forEach(([date, value]) => {
        if (!value || typeof value !== "object") {
            return;
        }

        normalized[date] = {};

        Object.entries(value).forEach(([habitId, completed]) => {
            normalized[date][habitId] = Boolean(completed);
        });
    });

    return normalized;
}

function normalizeGoals(goals) {
    if (!Array.isArray(goals)) {
        return [];
    }

    return goals.map((goal, index) => ({
        id: goal.id || `goal-${Date.now()}-${index}`,
        name: goal.name || "Untitled Goal",
        target: Math.max(1, Number(goal.target) || 1),
        progress: Math.max(
            0,
            Number(goal.progress) || 0
        ),
        completed: Boolean(goal.completed),
        createdAt: goal.createdAt || Date.now()
    }));
}

/* =========================================================
   DATE UTILITIES
========================================================= */

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseDate(key) {
    const [year, month, day] = key.split("-").map(Number);

    return new Date(
        year,
        month - 1,
        day
    );
}

function startOfDay(date) {
    return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );
}

function isSameDay(a, b) {
    return dateKey(a) === dateKey(b);
}

function daysInMonth(year, month) {
    return new Date(
        year,
        month + 1,
        0
    ).getDate();
}

function addDays(date, amount) {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
}

function startOfWeek(date) {
    const result = startOfDay(date);

    const day = result.getDay();

    const mondayOffset =
        day === 0 ? -6 : 1 - day;

    if (state.settings.weekStart === "sunday") {
        result.setDate(
            result.getDate() - day
        );
    } else {
        result.setDate(
            result.getDate() + mondayOffset
        );
    }

    return result;
}

function formatDate(date, options = {}) {
    return new Intl.DateTimeFormat(
        undefined,
        {
            year: "numeric",
            month: "long",
            day: "numeric",
            ...options
        }
    ).format(date);
}

function formatMonth(date) {
    return new Intl.DateTimeFormat(
        undefined,
        {
            month: "long",
            year: "numeric"
        }
    ).format(date);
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

    renderApp();
    rotateQuote();

    setInterval(rotateQuote, 8000);
}

/*
   The visual markup uses the current v2 IDs while the application logic
   retains its established data-attribute contract. These aliases keep the
   rendering and interaction layer decoupled from presentation-only changes.
*/
function initializeDomCompatibility() {
    const addData = (selector, key, value = "") => {
        document.querySelectorAll(selector).forEach(element => {
            element.dataset[key] = value;
        });
    };

    document.querySelectorAll(".page[data-page-view]").forEach(page => {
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
        trackedDays: "#statDaysTracked"
    };
    Object.entries(statistics).forEach(([key, selector]) => addData(selector, "stat", key));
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
        "#closeHabitModalBtn, #cancelHabitBtn, #closeGoalModalBtn, #cancelGoalBtn": "close-modal"
    };
    Object.entries(actions).forEach(([selector, action]) => addData(selector, "action", action));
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

    document.querySelectorAll(".quick-actions-panel [data-page]").forEach(button => {
        button.addEventListener("click", () => navigate(button.dataset.page));
    });

    document.querySelectorAll(".modal-backdrop").forEach(modal => {
        modal.addEventListener("click", event => {
            if (event.target === modal) closeAllModals();
        });
    });
}

/* =========================================================
   GLOBAL EVENTS
========================================================= */

function setupGlobalEvents() {
    bindGlobalEvents({
        handleAction: target => handleGlobalClick({ target }),
        closeAllModals,
        closeSidebar
    });
}

function handleGlobalClick(event) {
    const target = event.target.closest(
        "[data-action]"
    );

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
            if (state.settings.todayBehavior === "dashboard" || state.settings.todayBehavior === "calendar") {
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
            toggleHabitCompletion(
                target.dataset.habitId,
                target.dataset.date
            );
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
            changeGoalProgress(
                target.dataset.id,
                1
            );
            break;

        case "goal-decrease":
            changeGoalProgress(
                target.dataset.id,
                -1
            );
            break;

        case "toggle-goal":
            toggleGoalCompletion(
                target.dataset.id
            );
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
    navigation.setupNavigation(navigate);
}

function navigate(page) {
    navigation.navigate(page, { renderCurrentPage, closeSidebar });

    const pageTitle = $("#topbarPageTitle");
    const titles = {
        dashboard: "Dashboard",
        calendar: "Calendar",
        statistics: "Statistics",
        goals: "Goals",
        settings: "Settings"
    };
    if (pageTitle) pageTitle.textContent = titles[state.currentPage];
}

function renderNavigation() {
    navigation.renderNavigation();
}

function renderPage() {
    navigation.renderPage(renderCurrentPage);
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
}

/* =========================================================
   TOP BAR
========================================================= */

function renderTopBar() {
    const dateElements = $$(
        "[data-current-date]"
    );

    dateElements.forEach(element => {
        element.textContent = formatDate(
            new Date(),
            {
                weekday: "long",
                month: "short",
                day: "numeric"
            }
        );
    });

    const monthElements = $$(
        "[data-current-month]"
    );

    monthElements.forEach(element => {
        element.textContent =
            formatMonth(state.currentDate);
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

    title.textContent =
        `${greeting}, Tirthraj 👋`;

    const date = $("[data-hero-date]");

    if (date) {
        date.textContent = formatDate(
            new Date(),
            {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric"
            }
        );
    }
}

/* =========================================================
   STATISTICS
========================================================= */

function calculateCurrentStreak() {
    const today = startOfDay(new Date());

    let streak = 0;
    let cursor = today;

    while (true) {
        const key = dateKey(cursor);

        if (!hasAnyCompletion(key)) {
            break;
        }

        streak++;
        cursor = addDays(cursor, -1);
    }

    return streak;
}

function calculateBestStreak() {
    const dates = Object.keys(state.history)
        .filter(date => hasAnyCompletion(date))
        .sort();

    if (!dates.length) {
        return 0;
    }

    let best = 1;
    let current = 1;

    for (let i = 1; i < dates.length; i++) {
        const previous = parseDate(
            dates[i - 1]
        );

        const currentDate = parseDate(
            dates[i]
        );

        const difference =
            Math.round(
                (
                    currentDate -
                    previous
                ) /
                    86400000
            );

        if (difference === 1) {
            current++;
            best = Math.max(best, current);
        } else {
            current = 1;
        }
    }

    return best;
}

function hasAnyCompletion(key) {
    const day = state.history[key];

    if (!day) return false;

    return Object.values(day)
        .some(Boolean);
}

function getCompletionStats() {
    const habitCount = state.habits.length;

    if (!habitCount) {
        return {
            total: 0,
            completed: 0,
            rate: 0
        };
    }

    const allDates = Object.keys(
        state.history
    );

    let total = 0;
    let completed = 0;

    allDates.forEach(date => {
        state.habits.forEach(habit => {
            total++;

            if (
                state.history[date] &&
                state.history[date][habit.id]
            ) {
                completed++;
            }
        });
    });

    return {
        total,
        completed,
        rate: total
            ? Math.round(
                  (completed / total) * 100
              )
            : 0
    };
}

function getTrackedDays() {
    return Object.keys(state.history)
        .filter(hasAnyCompletion)
        .length;
}

function renderStatisticsCards() {
    const currentStreak =
        calculateCurrentStreak();

    const bestStreak =
        calculateBestStreak();

    const stats =
        getCompletionStats();

    const values = {
        currentStreak,
        bestStreak,
        completionRate: `${stats.rate}%`,
        activeHabits: state.habits.length,
        trackedDays: getTrackedDays()
    };

    Object.entries(values).forEach(
        ([key, value]) => {
            const elements = $$(
                `[data-stat="${key}"]`
            );

            elements.forEach(element => {
                element.textContent = value;
            });
        }
    );
}

/* =========================================================
   HABIT TRACKER
========================================================= */

function renderHabitTracker() {
    const container =
        $("[data-habit-tracker]");

    if (!container) return;

    const year =
        state.currentDate.getFullYear();

    const month =
        state.currentDate.getMonth();

    const totalDays =
        daysInMonth(year, month);

    const fragment =
        document.createDocumentFragment();

    const table = createElement(
        "div",
        "habit-grid"
    );

    const header =
        createElement(
            "div",
            "habit-grid-header"
        );

    const habitHeader =
        createElement(
            "div",
            "habit-header-name"
        );

    habitHeader.textContent = "Habit";

    header.appendChild(habitHeader);

    for (
        let day = 1;
        day <= totalDays;
        day++
    ) {
        const date = new Date(
            year,
            month,
            day
        );

        const cell =
            createElement(
                "div",
                "day-header"
            );

        if (isSameDay(
            date,
            new Date()
        )) {
            cell.classList.add("today");
        }

        const weekday =
            new Intl.DateTimeFormat(
                undefined,
                {
                    weekday: "short"
                }
            ).format(date);

        cell.innerHTML = `
            <span>${escapeHTML(
                weekday
            )}</span>
            <strong>${day}</strong>
        `;

        header.appendChild(cell);
    }

    table.appendChild(header);

    state.habits.forEach(habit => {
        const row =
            createElement(
                "div",
                "habit-row"
            );

        const info =
            createElement(
                "div",
                "habit-row-info"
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
        `;

        row.appendChild(info);

        for (
            let day = 1;
            day <= totalDays;
            day++
        ) {
            const date = new Date(
                year,
                month,
                day
            );

            const key = dateKey(date);

            const completed =
                Boolean(
                    state.history[key] &&
                    state.history[key][habit.id]
                );

            const button =
                createElement(
                    "button",
                    "habit-day"
                );

            button.type = "button";

            button.dataset.action =
                "toggle-day";

            button.dataset.habitId =
                habit.id;

            button.dataset.date =
                key;

            button.setAttribute(
                "aria-label",
                `${habit.name} on ${formatDate(
                    date
                )}: ${
                    completed
                        ? "completed"
                        : "not completed"
                }`
            );

            if (
                isSameDay(
                    date,
                    new Date()
                )
            ) {
                button.classList.add(
                    "today"
                );
            }

            if (completed) {
                button.classList.add(
                    "completed"
                );

                button.innerHTML =
                    "✓";
            } else {
                button.innerHTML =
                    "○";
            }

            row.appendChild(button);
        }

        table.appendChild(row);
    });

    fragment.appendChild(table);

    container.replaceChildren(
        fragment
    );
}

/* =========================================================
   CALENDAR PAGE
========================================================= */

function renderCalendarPage() {
    const container =
        $("[data-calendar-page]");

    if (!container) return;

    renderCalendarGrid(container);
}

function renderCalendarGrid(container) {
    const year =
        state.currentDate.getFullYear();

    const month =
        state.currentDate.getMonth();

    const totalDays =
        daysInMonth(year, month);

    const firstDay =
        new Date(year, month, 1);

    const start =
        startOfWeek(firstDay);

    const grid =
        createElement(
            "div",
            "calendar-grid"
        );

    const weekdayNames =
        getWeekdayNames();

    weekdayNames.forEach(day => {
        const header =
            createElement(
                "div",
                "calendar-weekday"
            );

        header.textContent = day;

        grid.appendChild(header);
    });

    let cursor = start;

    const totalCells =
        Math.ceil(
            (
                totalDays +
                getWeekdayOffset(
                    firstDay
                )
            ) / 7
        ) * 7;

    for (
        let i = 0;
        i < totalCells;
        i++
    ) {
        const date = cursor;

        const cell =
            createElement(
                "div",
                "calendar-cell"
            );

        if (
            date.getMonth() !== month
        ) {
            cell.classList.add(
                "other-month"
            );
        }

        if (
            isSameDay(
                date,
                new Date()
            )
        ) {
            cell.classList.add(
                "today"
            );
        }

        const key =
            dateKey(date);

        const completed = countCompletedOnDate(key);
        const total = state.habits.length;
        const percentage = total ? Math.round((completed / total) * 100) : 0;
        const toggleList = createElement("div", "calendar-habit-toggles");

        cell.innerHTML = `<div class="calendar-cell-heading"><span class="calendar-date">${date.getDate()}</span>${
            state.settings.calendarShowCounts ? `<small>${completed}/${total}</small>` : ""
        }</div><div class="calendar-progress"><div class="calendar-progress-fill" style="width:${percentage}%"></div></div>`;

        state.habits.forEach(habit => {
            const isCompleted = Boolean(state.history[key]?.[habit.id]);
            const toggle = createElement("button", `calendar-habit-toggle${isCompleted ? " completed" : ""}`);
            toggle.type = "button";
            toggle.dataset.action = "toggle-day";
            toggle.dataset.habitId = habit.id;
            toggle.dataset.date = key;
            toggle.setAttribute("aria-label", `Toggle ${habit.name} for ${formatDate(date)}`);
            toggle.title = habit.name;
            toggle.textContent = state.settings.calendarShowTicks ? (isCompleted ? "✓" : "○") : habit.icon;
            toggleList.appendChild(toggle);
        });

        if (state.settings.calendarShowStreaks) {
            const streak = calculateStreakEndingOn(date);
            const streakLabel = createElement("small", "calendar-streak");
            streakLabel.textContent = streak ? `${streak} day streak` : "No streak";
            cell.appendChild(streakLabel);
        }

        cell.appendChild(toggleList);

        grid.appendChild(cell);

        cursor =
            addDays(
                cursor,
                1
            );
    }

    container.replaceChildren(
        grid
    );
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
    const day =
        date.getDay();

    if (
        state.settings.weekStart ===
        "sunday"
    ) {
        return day;
    }

    return day === 0
        ? 6
        : day - 1;
}

function getWeekdayNames() {
    const monday =
        [
            "Mon",
            "Tue",
            "Wed",
            "Thu",
            "Fri",
            "Sat",
            "Sun"
        ];

    const sunday =
        [
            "Sun",
            "Mon",
            "Tue",
            "Wed",
            "Thu",
            "Fri",
            "Sat"
        ];

    return state.settings.weekStart ===
        "sunday"
        ? sunday
        : monday;
}

function countCompletedOnDate(key) {
    if (!state.history[key]) {
        return 0;
    }

    return state.habits.filter(
        habit =>
            state.history[key][habit.id]
    ).length;
}

function changeMonth(amount) {
    state.currentDate = new Date(
        state.currentDate.getFullYear(),
        state.currentDate.getMonth() +
            amount,
        1
    );

    renderApp();
}

/* =========================================================
   HABIT COMPLETION
========================================================= */

function toggleHabitCompletion(
    habitId,
    key
) {
    const habit =
        state.habits.find(
            item =>
                item.id === habitId
        );

    if (!habit) return;

    if (!state.history[key]) {
        state.history[key] = {};
    }

    const newValue =
        !Boolean(
            state.history[key][habitId]
        );

    state.history[key][habitId] =
        newValue;

    saveHistory();

    if (newValue) {
        showCompletionFeedback(
            habit.name
        );
    }

    renderApp();

    if (
        state.currentPage ===
        "statistics"
    ) {
        updateCharts();
    }
}

function showCompletionFeedback(
    habitName
) {
    const toast =
        createElement(
            "div",
            "habit-toast"
        );

    toast.innerHTML = `
        <span class="toast-check">
            ✓
        </span>
        <span>
            ${escapeHTML(
                habitName
            )} completed
        </span>
    `;

    document.body.appendChild(
        toast
    );

    requestAnimationFrame(() => {
        toast.classList.add(
            "show"
        );
    });

    setTimeout(() => {
        toast.classList.remove(
            "show"
        );

        setTimeout(
            () => toast.remove(),
            300
        );
    }, 1800);
}

/* =========================================================
   TODAY OVERVIEW
========================================================= */

function renderTodayOverview() {
    const container =
        $("[data-today-overview]");

    if (!container) return;

    const today =
        dateKey(new Date());

    const completed =
        countCompletedOnDate(today);

    const total =
        state.habits.length;

    const percentage =
        total
            ? Math.round(
                  (completed / total) *
                      100
              )
            : 0;

    const progress =
        $("[data-today-progress]");

    if (progress) {
        progress.style.width =
            `${percentage}%`;
    }

    const count =
        $("[data-today-count]");

    if (count) {
        count.textContent =
            `${completed} / ${total} habits completed`;
    }

    const completedCount = $("#todayCompletedCount");
    const totalCount = $("#todayTotalCount");
    if (completedCount) completedCount.textContent = completed;
    if (totalCount) totalCount.textContent = total;

    const list =
        $("[data-today-list]");

    if (!list) return;

    list.replaceChildren();

    state.habits.forEach(habit => {
        const completed =
            Boolean(
                state.history[today] &&
                state.history[today][
                    habit.id
                ]
            );

        const item =
            createElement(
                "div",
                "today-habit"
            );

        item.innerHTML = `
            <div class="today-habit-info">
                <span class="habit-icon">
                    ${escapeHTML(
                        habit.icon
                    )}
                </span>
                <span>
                    ${escapeHTML(
                        habit.name
                    )}
                </span>
            </div>

            <button
                type="button"
                class="today-toggle ${
                    completed
                        ? "completed"
                        : ""
                }"
                data-action="toggle-day"
                data-habit-id="${
                    escapeHTML(
                        habit.id
                    )
                }"
                data-date="${today}"
                aria-label="Toggle ${
                    escapeHTML(
                        habit.name
                    )
                }"
            >
                ${
                    completed
                        ? "✓"
                        : "○"
                }
            </button>
        `;

        list.appendChild(item);
    });
}

/* =========================================================
   WEEKLY SUMMARY
========================================================= */

function renderWeeklySummary() {
    const start =
        startOfWeek(new Date());

    const dates = [];

    for (let i = 0; i < 7; i++) {
        dates.push(
            addDays(start, i)
        );
    }

    let completed = 0;
    let total = 0;

    const daily = [];

    dates.forEach(date => {
        const key =
            dateKey(date);

        const count =
            countCompletedOnDate(key);

        completed += count;
        total += state.habits.length;

        daily.push({
            date,
            count
        });
    });

    const percentage =
        total
            ? Math.round(
                  (completed / total) *
                      100
              )
            : 0;

    const best =
        daily.reduce(
            (bestDay, item) =>
                item.count >
                bestDay.count
                    ? item
                    : bestDay,
            {
                date: dates[0],
                count: -1
            }
        );

    const completedElement =
        $("[data-week-completed]");

    if (completedElement) {
        completedElement.textContent =
            `${completed} / ${total}`;
    }

    const weeklyCompleted = $("#weeklyCompleted");
    const weeklyPossible = $("#weeklyPossible");
    if (weeklyCompleted) weeklyCompleted.textContent = completed;
    if (weeklyPossible) weeklyPossible.textContent = total;

    const rateElement =
        $("[data-week-rate]");

    if (rateElement) {
        rateElement.textContent =
            `${percentage}%`;
    }

    const weeklyProgress = $("#weeklyProgressBar");
    if (weeklyProgress) weeklyProgress.style.width = `${percentage}%`;

    const bestElement =
        $("[data-week-best]");

    if (bestElement) {
        bestElement.textContent =
            new Intl.DateTimeFormat(
                undefined,
                {
                    weekday: "long"
                }
            ).format(best.date);
    }
}

/* =========================================================
   HABIT MODAL
========================================================= */

function setupModalEvents() {
    const habitForm =
        $("#habit-form");

    if (habitForm) {
        habitForm.addEventListener(
            "submit",
            handleHabitSubmit
        );
    }

    const goalForm =
        $("#goal-form");

    if (goalForm) {
        goalForm.addEventListener(
            "submit",
            handleGoalSubmit
        );
    }

    const modalOverlay =
        $(".modal-overlay");

    if (modalOverlay) {
        modalOverlay.addEventListener(
            "click",
            event => {
                if (
                    event.target ===
                    modalOverlay
                ) {
                    closeAllModals();
                }
            }
        );
    }
}

function openHabitModal(
    habitId = null
) {
    const modal =
        $("#habit-modal");

    const form =
        $("#habit-form");

    if (!modal || !form) return;

    state.editingHabitId =
        habitId;

    const habit =
        habitId
            ? state.habits.find(
                  item =>
                      item.id ===
                      habitId
              )
            : null;

    const title =
        $("[data-habit-modal-title]");

    if (title) {
        title.textContent =
            habit
                ? "Edit Habit"
                : "Add Habit";
    }

    const deleteButton = $("#deleteHabitBtn");
    if (deleteButton) {
        deleteButton.hidden = !habit;
    }

    const name =
        $("#habit-name");

    const icon =
        $("#habit-icon");

    const category =
        $("#habit-category");

    const target =
        $("#habit-target");

    const frequency =
        $("#habit-frequency");

    if (name) {
        name.value =
            habit?.name || "";
    }

    if (icon) {
        icon.value =
            habit?.icon || "⭐";
    }

    if (category) {
        category.value =
            habit?.category ||
            "Personal";
    }

    if (target) {
        target.value = habit?.frequency === "daily"
            ? "daily"
            : String(habit?.target || 7);
    }

    if (frequency) {
        frequency.value =
            habit?.frequency ||
            "daily";
    }

    populateIconPicker(
        habit?.icon || "⭐"
    );

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("open");

    setTimeout(
        () => name?.focus(),
        100
    );
}

function populateIconPicker(
    selected
) {
    const picker =
        $("[data-icon-picker]");

    if (!picker) return;

    picker.replaceChildren();

    ICONS.forEach(icon => {
        const button =
            createElement(
                "button",
                `icon-option ${
                    icon === selected
                        ? "selected"
                        : ""
                }`
            );

        button.type = "button";
        button.textContent = icon;

        button.addEventListener(
            "click",
            () => {
                const input =
                    $("#habit-icon");

                if (input) {
                    input.value =
                        icon;
                }

                $$(".icon-option").forEach(
                    option =>
                        option.classList.remove(
                            "selected"
                        )
                );

                button.classList.add(
                    "selected"
                );
            }
        );

        picker.appendChild(button);
    });
}

function handleHabitSubmit(event) {
    event.preventDefault();

    const form =
        event.currentTarget;

    const name =
        $("#habit-name")?.value.trim();

    const icon =
        $("#habit-icon")?.value ||
        "⭐";

    const category =
        $("#habit-category")?.value ||
        "Other";

    const targetValue = $("#habit-target")?.value || "daily";
    const frequency = targetValue === "daily" ? "daily" : "weekly";
    const target = frequency === "daily"
        ? 7
        : Math.max(1, Number(targetValue) || 1);

    if (!name) {
        showToast(
            "Please enter a habit name."
        );
        return;
    }

    if (state.editingHabitId) {
        const habit =
            state.habits.find(
                item =>
                    item.id ===
                    state.editingHabitId
            );

        if (habit) {
            habit.name = name;
            habit.icon = icon;
            habit.category =
                category;
            habit.target = target;
            habit.frequency =
                frequency;
        }
    } else {
        state.habits.push({
            id: createId("habit"),
            name,
            icon,
            category,
            target,
            frequency,
            createdAt: Date.now()
        });
    }

    saveHabits();

    closeAllModals();
    form.reset();

    renderApp();
}

function deleteHabit(habitId) {
    const habit =
        state.habits.find(
            item =>
                item.id === habitId
        );

    if (!habit) return;

    const confirmed =
        window.confirm(
            `Delete "${habit.name}"?\n\nHistorical completion data will also be removed for this habit.`
        );

    if (!confirmed) return;

    state.habits =
        state.habits.filter(
            item =>
                item.id !== habitId
        );

    Object.keys(
        state.history
    ).forEach(date => {
        delete state.history[
            date
        ][habitId];

        if (
            Object.keys(
                state.history[date]
            ).length === 0
        ) {
            delete state.history[
                date
            ];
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

function openGoalModal(
    goalId = null
) {
    const modal =
        $("#goal-modal");

    const form =
        $("#goal-form");

    if (!modal || !form) return;

    state.editingGoalId =
        goalId;

    const goal =
        goalId
            ? state.goals.find(
                  item =>
                      item.id ===
                      goalId
              )
            : null;

    const title =
        $("[data-goal-modal-title]");

    if (title) {
        title.textContent =
            goal
                ? "Edit Goal"
                : "Add Goal";
    }

    const deleteButton = $("#deleteGoalBtn");
    if (deleteButton) {
        deleteButton.hidden = !goal;
    }

    const name =
        $("#goal-name");

    const target =
        $("#goal-target");

    const progress =
        $("#goal-progress");

    if (name) {
        name.value =
            goal?.name || "";
    }

    if (target) {
        target.value =
            goal?.target || 100;
    }

    if (progress) {
        progress.value =
            goal?.progress || 0;
    }

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("open");

    setTimeout(
        () => name?.focus(),
        100
    );
}

function handleGoalSubmit(event) {
    event.preventDefault();

    const name =
        $("#goal-name")?.value.trim();

    const target =
        Math.max(
            1,
            Number(
                $("#goal-target")?.value
            ) || 1
        );

    const progress =
        Math.min(
            target,
            Math.max(
                0,
                Number(
                    $("#goal-progress")
                        ?.value
                ) || 0
            )
        );

    if (!name) {
        showToast(
            "Please enter a goal name."
        );
        return;
    }

    if (state.editingGoalId) {
        const goal =
            state.goals.find(
                item =>
                    item.id ===
                    state.editingGoalId
            );

        if (goal) {
            goal.name = name;
            goal.target = target;
            goal.progress = progress;
            goal.completed =
                progress >= target;
        }
    } else {
        state.goals.push({
            id: createId("goal"),
            name,
            target,
            progress,
            completed:
                progress >= target,
            createdAt: Date.now()
        });
    }

    saveGoals();

    closeAllModals();

    renderGoals();
}

function renderGoals() {
    const container =
        $("[data-goals-list]");

    if (!container) return;

    const completedGoals = state.goals.filter(goal => goal.completed).length;
    const activeGoals = state.goals.length - completedGoals;
    const averageProgress = state.goals.length
        ? Math.round(state.goals.reduce((sum, goal) => sum + (goal.progress / goal.target) * 100, 0) / state.goals.length)
        : 0;
    const goalSummary = [
        ["#activeGoalsCount", activeGoals],
        ["#completedGoalsCount", completedGoals],
        ["#averageGoalProgress", averageProgress]
    ];
    goalSummary.forEach(([selector, value]) => {
        const element = $(selector);
        if (element) element.textContent = value;
    });

    container.replaceChildren();

    if (!state.goals.length) {
        const empty =
            createElement(
                "div",
                "empty-state"
            );

        empty.innerHTML = `
            <div class="empty-icon">
                🎯
            </div>
            <h3>No goals yet</h3>
            <p>
                Add your first goal and
                start tracking your progress.
            </p>
            <button
                type="button"
                class="primary-button"
                data-action="open-add-goal"
            >
                + Add Goal
            </button>
        `;

        container.appendChild(
            empty
        );

        return;
    }

    state.goals.forEach(goal => {
        const percentage =
            Math.min(
                100,
                Math.round(
                    (
                        goal.progress /
                        goal.target
                    ) * 100
                )
            );

        const card =
            createElement(
                "article",
                `goal-card ${
                    goal.completed
                        ? "completed"
                        : ""
                }`
            );

        card.innerHTML = `
            <div class="goal-card-top">
                <div>
                    <h3>
                        ${escapeHTML(
                            goal.name
                        )}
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
                        data-id="${escapeHTML(
                            goal.id
                        )}"
                        aria-label="Edit goal"
                    >
                        ✎
                    </button>

                    <button
                        type="button"
                        data-action="delete-goal"
                        data-id="${escapeHTML(
                            goal.id
                        )}"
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
                        data-id="${escapeHTML(
                            goal.id
                        )}"
                        aria-label="Decrease goal progress"
                    >
                        −
                    </button>

                    <button
                        type="button"
                        data-action="goal-increase"
                        data-id="${escapeHTML(
                            goal.id
                        )}"
                        aria-label="Increase goal progress"
                    >
                        +
                    </button>
                </div>

                <button
                    type="button"
                    class="goal-complete-button"
                    data-action="toggle-goal"
                    data-id="${escapeHTML(
                        goal.id
                    )}"
                >
                    ${
                        goal.completed
                            ? "Completed ✓"
                            : "Mark complete"
                    }
                </button>
            </div>
        `;

        container.appendChild(
            card
        );
    });
}

function changeGoalProgress(
    goalId,
    amount
) {
    const goal =
        state.goals.find(
            item =>
                item.id === goalId
        );

    if (!goal) return;

    goal.progress =
        Math.max(
            0,
            Math.min(
                goal.target,
                goal.progress +
                    amount
            )
        );

    goal.completed =
        goal.progress >=
        goal.target;

    saveGoals();

    closeAllModals();
    renderGoals();
}

function toggleGoalCompletion(
    goalId
) {
    const goal =
        state.goals.find(
            item =>
                item.id === goalId
        );

    if (!goal) return;

    goal.completed =
        !goal.completed;

    if (goal.completed) {
        goal.progress =
            goal.target;
    }

    saveGoals();

    renderGoals();
}

function deleteGoal(goalId) {
    const goal =
        state.goals.find(
            item =>
                item.id === goalId
        );

    if (!goal) return;

    if (
        !window.confirm(
            `Delete "${goal.name}"?`
        )
    ) {
        return;
    }

    state.goals =
        state.goals.filter(
            item =>
                item.id !== goalId
        );

    saveGoals();

    renderGoals();
}

/* =========================================================
   STATISTICS PAGE
========================================================= */

function renderStatistics() {
    const stats =
        getCompletionStats();

    const elements = {
        overall: stats.rate,
        current: calculateCurrentStreak(),
        best: calculateBestStreak(),
        completed: stats.completed,
        tracked: getTrackedDays()
    };

    Object.entries(elements).forEach(
        ([key, value]) => {
            const element =
                $(
                    `[data-stat-page="${key}"]`
                );

            if (element) {
                element.textContent =
                    key === "overall"
                        ? `${value}%`
                        : value;
            }
        }
    );

    renderHabitPerformance();
    updateCharts();
}

function renderHabitPerformance() {
    const container =
        $("[data-habit-performance]");

    if (!container) return;

    container.replaceChildren();

    if (!state.habits.length) {
        return;
    }

    const performance =
        state.habits.map(habit => {
            let completed = 0;
            let total = 0;

            Object.values(
                state.history
            ).forEach(day => {
                total++;

                if (
                    day[habit.id]
                ) {
                    completed++;
                }
            });

            return {
                habit,
                completed,
                total,
                rate: total
                    ? Math.round(
                          (
                              completed /
                              total
                          ) * 100
                      )
                    : 0
            };
        });

    performance.sort(
        (a, b) =>
            b.rate - a.rate
    );

    performance.forEach(item => {
        const row =
            createElement(
                "div",
                "performance-row"
            );

        row.innerHTML = `
            <div class="performance-name">
                <span class="habit-icon">
                    ${escapeHTML(
                        item.habit.icon
                    )}
                </span>

                <span>
                    ${escapeHTML(
                        item.habit.name
                    )}
                </span>
            </div>

            <div class="performance-bar">
                <div
                    style="width:${item.rate}%"
                ></div>
            </div>

            <strong>
                ${item.rate}%
            </strong>
        `;

        container.appendChild(
            row
        );
    });

    const best =
        performance[0];

    const worst =
        performance[
            performance.length - 1
        ];

    const bestElement =
        $("[data-best-habit]");

    if (bestElement && best) {
        bestElement.textContent =
            best.habit.name;
    }

    const worstElement =
        $("[data-lowest-habit]");

    if (worstElement && worst) {
        worstElement.textContent =
            worst.habit.name;
    }
}

/* =========================================================
   CHARTS
========================================================= */

function updateCharts() {
    if (
        typeof Chart ===
        "undefined"
    ) {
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
    const canvas =
        $("#daily-completion-chart");

    if (!canvas) return;

    destroyChart("daily");

    const today =
        startOfDay(new Date());

    const labels = [];
    const values = [];

    for (let i = 6; i >= 0; i--) {
        const date =
            addDays(today, -i);

        labels.push(
            new Intl.DateTimeFormat(
                undefined,
                {
                    weekday: "short"
                }
            ).format(date)
        );

        values.push(
            getDailyCompletionRate(
                date
            )
        );
    }

    state.charts.daily =
        new Chart(
            canvas.getContext("2d"),
            {
                type: "line",
                data: {
                    labels,
                    datasets: [
                        {
                            label:
                                "Completion",
                            data: values,
                            borderWidth: 2,
                            tension: 0.4,
                            fill: true,
                            pointRadius: 3
                        }
                    ]
                },
                options:
                    chartOptions(
                        true
                    )
            }
        );
}

function createWeeklyChart() {
    const canvas =
        $("#weekly-completion-chart");

    if (!canvas) return;

    destroyChart("weekly");

    const labels = [];
    const values = [];

    const currentWeek =
        startOfWeek(new Date());

    for (let i = 7; i >= 0; i--) {
        const start =
            addDays(
                currentWeek,
                -i * 7
            );

        labels.push(
            new Intl.DateTimeFormat(
                undefined,
                {
                    month: "short",
                    day: "numeric"
                }
            ).format(start)
        );

        values.push(
            getWeeklyCompletionRate(
                start
            )
        );
    }

    state.charts.weekly =
        new Chart(
            canvas.getContext("2d"),
            {
                type: "bar",
                data: {
                    labels,
                    datasets: [
                        {
                            label:
                                "Completion",
                            data: values,
                            borderRadius: 8
                        }
                    ]
                },
                options:
                    chartOptions()
            }
        );
}

function createMonthlyChart() {
    const canvas =
        $("#monthly-completion-chart");

    if (!canvas) return;

    destroyChart("monthly");

    const labels = [];
    const values = [];

    const year =
        state.currentDate.getFullYear();

    for (let i = 11; i >= 0; i--) {
        const date =
            new Date(
                year,
                state.currentDate.getMonth() -
                    i,
                1
            );

        labels.push(
            new Intl.DateTimeFormat(
                undefined,
                {
                    month: "short"
                }
            ).format(date)
        );

        values.push(
            getMonthlyCompletionRate(
                date
            )
        );
    }

    state.charts.monthly =
        new Chart(
            canvas.getContext("2d"),
            {
                type: "line",
                data: {
                    labels,
                    datasets: [
                        {
                            label:
                                "Completion",
                            data: values,
                            borderWidth: 2,
                            tension: 0.35
                        }
                    ]
                },
                options:
                    chartOptions(
                        true
                    )
            }
        );
}

function chartOptions(fill = false) {
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: state.settings.animations
            ? {
                  duration: 500
              }
            : false,
        plugins: {
            legend: {
                display: false
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                ticks: {
                    callback:
                        value =>
                            `${value}%`
                },
                grid: {
                    drawBorder: false
                }
            },
            x: {
                grid: {
                    display: false
                }
            }
        }
    };
}

function getDailyCompletionRate(
    date
) {
    const key =
        dateKey(date);

    return calculateRateForDates(
        [key]
    );
}

function getWeeklyCompletionRate(
    start
) {
    const dates = [];

    for (let i = 0; i < 7; i++) {
        dates.push(
            dateKey(
                addDays(
                    start,
                    i
                )
            )
        );
    }

    return calculateRateForDates(
        dates
    );
}

function getMonthlyCompletionRate(
    date
) {
    const total =
        daysInMonth(
            date.getFullYear(),
            date.getMonth()
        );

    const dates = [];

    for (let i = 1; i <= total; i++) {
        dates.push(
            dateKey(
                new Date(
                    date.getFullYear(),
                    date.getMonth(),
                    i
                )
            )
        );
    }

    return calculateRateForDates(
        dates
    );
}

function calculateRateForDates(
    dates
) {
    if (!state.habits.length) {
        return 0;
    }

    let completed = 0;
    let possible = 0;

    dates.forEach(key => {
        state.habits.forEach(
            habit => {
                possible++;

                if (
                    state.history[key] &&
                    state.history[key][
                        habit.id
                    ]
                ) {
                    completed++;
                }
            }
        );
    });

    return possible
        ? Math.round(
              (
                  completed /
                  possible
              ) * 100
          )
        : 0;
}

/* =========================================================
   SETTINGS
========================================================= */

function setupSettingsEvents() {
    document.addEventListener(
        "change",
        event => {
            const element =
                event.target;

            if (
                element.matches(
                    "[data-setting]"
                )
            ) {
                updateSetting(
                    element.dataset.setting,
                    element.type ===
                        "checkbox"
                        ? element.checked
                        : element.value
                );
            }
        }
    );

    document.addEventListener(
        "input",
        event => {
            const element =
                event.target;

            if (
                element.matches(
                    "[data-setting='accent']"
                )
            ) {
                updateSetting(
                    "accent",
                    element.value
                );
            }
        }
    );

    $$("#themeSelector [data-theme-value]").forEach(button => {
        button.addEventListener("click", () => {
            updateSetting("theme", button.dataset.themeValue);
        });
    });

    const accentValues = {
        blue: "#4f6df5",
        purple: "#8667d9",
        green: "#26a269",
        orange: "#e99142",
        pink: "#d65d9d"
    };

    $$("#accentPicker [data-accent]").forEach(button => {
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
    const settings =
        state.settings;

    const controls =
        $$("[data-setting]");

    controls.forEach(control => {
        const key =
            control.dataset.setting;

        if (!(key in settings)) {
            return;
        }

        if (
            control.type ===
            "checkbox"
        ) {
            control.checked =
                Boolean(
                    settings[key]
                );
        } else {
            control.value =
                settings[key];
        }
    });

    const habitCount =
        $("[data-setting-habit-count]");

    if (habitCount) {
        habitCount.textContent =
            state.habits.length;
    }

    const trackedDays =
        $("[data-setting-tracked-days]");

    if (trackedDays) {
        trackedDays.textContent =
            getTrackedDays();
    }

    const currentTheme =
        $("[data-setting-theme]");

    if (currentTheme) {
        currentTheme.textContent =
            settings.theme;
    }

    const version =
        $("[data-app-version]");

    if (version) {
        version.textContent =
            APP_VERSION;
    }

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
        currentStreak: "Current streak", bestStreak: "Best streak", completionRate: "Completion rate", activeHabits: "Active habits", daysTracked: "Days tracked", dailyProgress: "Daily progress", habitTracker: "Habit tracker", dailyReminder: "Daily reminder", weeklySummary: "Weekly summary", quickActions: "Quick actions"
    }).map(([key, label]) => switchControl(label, "Show this section on the dashboard.", `dashboard.${key}`, settings.dashboardSections[key])).join("");

    container.innerHTML = `
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">◉</div><div><h2>Profile</h2><p>Personalize the workspace shown in your sidebar and greeting.</p></div></div><div class="settings-options">
            <div class="form-grid"><div class="form-field"><label for="profileNameSetting">Profile name</label><input id="profileNameSetting" value="${escapeHTML(profile.name)}" maxlength="60"></div><div class="form-field"><label for="profileUsernameSetting">Username</label><input id="profileUsernameSetting" value="${escapeHTML(profile.username)}" maxlength="40"></div><div class="form-field form-field-full"><label for="profileBioSetting">Bio</label><input id="profileBioSetting" value="${escapeHTML(profile.bio)}" maxlength="120"></div><div class="form-field"><label for="profileAvatarSetting">Profile icon</label><input id="profileAvatarSetting" value="${escapeHTML(profile.avatar)}" maxlength="4"></div><div class="form-field"><label for="profileColorSetting">Profile color</label><input id="profileColorSetting" type="color" value="${escapeHTML(profile.color)}"></div></div><div class="settings-save-row"><button type="button" class="button button-primary" data-action="save-profile">Save profile</button></div>
        </div></section>
        <section class="panel settings-section"><div class="settings-section-heading"><div class="settings-section-icon">✦</div><div><h2>Advanced appearance</h2><p>Fine-tune the interface without changing your data.</p></div></div><div class="settings-options">
            <div class="setting-row"><div class="setting-info"><strong>Theme</strong><span>Follow your preference or the device setting.</span></div><select class="setting-select" data-setting="theme"><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></div>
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

    $$("#settingsCustomization [data-setting]").forEach(control => {
        const key = control.dataset.setting;
        if (key.startsWith("dashboard.")) control.checked = Boolean(settings.dashboardSections[key.slice(10)]);
        else if (control.type === "checkbox") control.checked = Boolean(settings[key]);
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
        color: $("#profileColorSetting")?.value || "#4f6df5"
    };
    saveSettings();
    applySettings();
    renderApp();
    showToast("Profile saved.");
}

function updateSetting(
    key,
    value
) {
    if (
        !Object.prototype.hasOwnProperty.call(
            DEFAULT_SETTINGS,
            key
        )
    ) {
        return;
    }

    state.settings[key] =
        value;

    saveSettings();
    applySettings();
    renderApp();
}

function applySettings() {
    const root =
        document.documentElement;

    root.dataset.theme =
        state.settings.theme;

    root.style.setProperty(
        "--accent",
        state.settings.accent
    );

    root.dataset.fontSize =
        state.settings.fontSize;

    root.classList.toggle(
        "compact-mode",
        Boolean(
            state.settings.compactMode
        )
    );

    root.classList.toggle(
        "reduced-motion",
        Boolean(
            state.settings.reducedMotion
        )
    );

    root.classList.toggle(
        "animations-disabled",
        !state.settings.animations
    );
}

function resetAppearance() {
    state.settings = {
        ...DEFAULT_SETTINGS
    };

    saveSettings();
    applySettings();
    renderApp();

    showToast(
        "Appearance settings reset."
    );
}

/* =========================================================
   QUOTES
========================================================= */

function rotateQuote() {
    const quoteElement =
        $("[data-quote]");

    if (!quoteElement) return;

    const random =
        QUOTES[
            Math.floor(
                Math.random() *
                    QUOTES.length
            )
        ];

    quoteElement.classList.add(
        "quote-changing"
    );

    setTimeout(() => {
        quoteElement.textContent =
            random;

        quoteElement.classList.remove(
            "quote-changing"
        );
    }, 150);
}

function renderQuote() {
    const quote =
        $("[data-quote]");

    if (
        quote &&
        !quote.textContent.trim()
    ) {
        quote.textContent =
            QUOTES[0];
    }
}

/* =========================================================
   DATA EXPORT
========================================================= */

function exportData() {
    const backup = {
        version: APP_VERSION,
        exportedAt:
            new Date().toISOString(),
        habits: state.habits,
        history: state.history,
        settings: state.settings,
        goals: state.goals
    };

    const json =
        JSON.stringify(
            backup,
            null,
            2
        );

    const blob =
        new Blob(
            [json],
            {
                type:
                    "application/json"
            }
        );

    const url =
        URL.createObjectURL(
            blob
        );

    const link =
        createElement(
            "a"
        );

    link.href = url;

    link.download =
        `habitflow-backup-${
            dateKey(new Date())
        }.json`;

    document.body.appendChild(
        link
    );

    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast(
        "Backup exported successfully."
    );
}

function triggerImport() {
    let input =
        $("#import-file");

    if (!input) {
        input =
            createElement(
                "input"
            );

        input.type = "file";
        input.accept =
            "application/json,.json";
        input.id =
            "import-file";
        input.hidden = true;

        document.body.appendChild(
            input
        );

        input.addEventListener(
            "change",
            handleImport
        );
    }

    input.value = "";
    input.click();
}

function handleImport(event) {
    const file =
        event.target.files?.[0];

    if (!file) return;

    const reader =
        new FileReader();

    reader.onload = () => {
        try {
            const data =
                JSON.parse(
                    reader.result
                );

            if (
                !data ||
                typeof data !==
                    "object"
            ) {
                throw new Error(
                    "Invalid backup."
                );
            }

            if (
                Array.isArray(
                    data.habits
                )
            ) {
                state.habits =
                    normalizeHabits(
                        data.habits
                    );
            }

            if (data.history) {
                state.history =
                    normalizeHistory(
                        data.history
                    );
            }

            if (data.settings) {
                state.settings = {
                    ...DEFAULT_SETTINGS,
                    ...data.settings
                };
            }

            if (
                Array.isArray(
                    data.goals
                )
            ) {
                state.goals =
                    normalizeGoals(
                        data.goals
                    );
            }

            saveHabits();
            saveHistory();
            saveSettings();
            saveGoals();

            applySettings();
            renderApp();

            showToast(
                "Backup imported successfully."
            );
        } catch (error) {
            console.error(error);

            showToast(
                "Unable to import this backup."
            );
        }
    };

    reader.readAsText(file);
}

/* =========================================================
   DATA RESET
========================================================= */

function clearHistory() {
    if (
        !window.confirm(
            "Clear all habit completion history?\n\nYour habits and goals will remain."
        )
    ) {
        return;
    }

    state.history = {};

    saveHistory();
    renderApp();

    showToast(
        "Habit history cleared."
    );
}

function resetTracker() {
    if (
        !window.confirm(
            "Reset HabitFlow?\n\nThis will remove habits, history and goals."
        )
    ) {
        return;
    }

    const secondConfirm =
        window.confirm(
            "Are you absolutely sure?"
        );

    if (!secondConfirm) return;

    state.habits =
        clone(DEFAULT_HABITS);

    state.history = {};
    state.goals = [];

    saveHabits();
    saveHistory();
    saveGoals();

    renderApp();

    showToast(
        "Tracker reset successfully."
    );
}

/* =========================================================
   MODALS
========================================================= */

function closeAllModals() {
    $$(".modal-backdrop").forEach(modal => {
        modal.classList.remove("open");
        modal.hidden = true;
        modal.setAttribute("aria-hidden", "true");
    });

    state.editingHabitId =
        null;

    state.editingGoalId =
        null;
}

/* =========================================================
   MOBILE SIDEBAR
========================================================= */

function toggleSidebar() {
    const sidebar =
        $(".sidebar");

    const overlay =
        $(".sidebar-overlay");

    if (!sidebar) return;

    sidebar.classList.toggle("mobile-open");

    overlay?.classList.toggle(
        "visible"
    );
}

function closeSidebar() {
    const sidebar =
        $(".sidebar");

    const overlay =
        $(".sidebar-overlay");

    sidebar?.classList.remove("mobile-open");

    overlay?.classList.remove(
        "visible"
    );
}

/* =========================================================
   TOAST
========================================================= */

function showToast(message) {
    const existing =
        $(".global-toast");

    if (existing) {
        existing.remove();
    }

    const toast =
        createElement(
            "div",
            "global-toast"
        );

    toast.textContent =
        message;

    document.body.appendChild(
        toast
    );

    requestAnimationFrame(() => {
        toast.classList.add(
            "show"
        );
    });

    setTimeout(() => {
        toast.classList.remove(
            "show"
        );

        setTimeout(
            () => toast.remove(),
            250
        );
    }, 2500);
}

/* =========================================================
   UTILITY
========================================================= */

function createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 9)}`;
}

function debounce(
    callback,
    delay
) {
    let timeout;

    return (...args) => {
        clearTimeout(timeout);

        timeout =
            setTimeout(
                () =>
                    callback(
                        ...args
                    ),
                delay
            );
    };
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

    importData:
        triggerImport,

    addGoal: openGoalModal,

    clearHistory,

    resetTracker,

    render: renderApp
};
