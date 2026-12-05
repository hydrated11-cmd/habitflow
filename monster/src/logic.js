"use strict";

/*
 * HabitFlow pure logic.
 *
 * Everything here is DOM-free and state-free: functions take explicit
 * arguments and return values, so the same code runs in the browser
 * (window.HabitFlowModules.logic) and under Node's test runner
 * (require("./src/logic.js")).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.HabitFlowModules = root.HabitFlowModules || {};
        root.HabitFlowModules.logic = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    /* -------------------------------------------------------
       Dates
    ------------------------------------------------------- */

    function dateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function parseDate(key) {
        const [year, month, day] = key.split("-").map(Number);
        return new Date(year, month - 1, day);
    }

    function startOfDay(date) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }

    function isSameDay(a, b) {
        return dateKey(a) === dateKey(b);
    }

    function daysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }

    function addDays(date, amount) {
        const result = new Date(date);
        result.setDate(result.getDate() + amount);
        return result;
    }

    /** First day of the week containing `date`. weekStart: "monday" | "sunday". */
    function startOfWeek(date, weekStart = "monday") {
        const result = startOfDay(date);
        const day = result.getDay();

        if (weekStart === "sunday") {
            result.setDate(result.getDate() - day);
        } else {
            const mondayOffset = day === 0 ? -6 : 1 - day;
            result.setDate(result.getDate() + mondayOffset);
        }

        return result;
    }

    function formatDate(date, options = {}) {
        return new Intl.DateTimeFormat(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
            ...options,
        }).format(date);
    }

    function formatMonth(date) {
        return new Intl.DateTimeFormat(undefined, {
            month: "long",
            year: "numeric",
        }).format(date);
    }

    /* -------------------------------------------------------
       Escaping (quotes included — safe for attribute sinks)
    ------------------------------------------------------- */

    function escapeHTML(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    /* -------------------------------------------------------
       Normalization
    ------------------------------------------------------- */

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function normalizeHabits(
        habits,
        fallback = [],
        categories = [],
        now = Date.now(),
    ) {
        if (!Array.isArray(habits)) {
            return clone(fallback);
        }

        return habits.map((habit, index) => ({
            id: habit.id || `habit-${now}-${index}`,
            name: habit.name || "Untitled Habit",
            icon: habit.icon || "⭐",
            category:
                Array.isArray(categories) && categories.includes(habit.category)
                    ? habit.category
                    : "Other",
            target: Math.max(1, Number(habit.target) || 1),
            frequency: habit.frequency === "daily" ? "daily" : "weekly",
            createdAt: habit.createdAt || now,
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

    function normalizeGoals(goals, now = Date.now()) {
        if (!Array.isArray(goals)) {
            return [];
        }

        return goals.map((goal, index) => ({
            id: goal.id || `goal-${now}-${index}`,
            name: goal.name || "Untitled Goal",
            target: Math.max(1, Number(goal.target) || 1),
            progress: Math.max(0, Number(goal.progress) || 0),
            completed: Boolean(goal.completed),
            createdAt: goal.createdAt || now,
        }));
    }

    /** Deep-ish merge: top level + profile + dashboardSections are merged, not replaced. */
    function mergeSettings(defaults, incoming) {
        const settings =
            incoming && typeof incoming === "object" ? incoming : {};
        return {
            ...defaults,
            ...settings,
            profile: {
                ...(defaults.profile || {}),
                ...(settings.profile || {}),
            },
            dashboardSections: {
                ...(defaults.dashboardSections || {}),
                ...(settings.dashboardSections || {}),
            },
        };
    }

    /* -------------------------------------------------------
       Streaks
    ------------------------------------------------------- */

    function hasAnyCompletion(history, key) {
        const day = history[key];
        if (!day) return false;
        return Object.values(day).some(Boolean);
    }

    /**
     * Current streak with day-not-over grace: if `today` has no check-in
     * yet, the streak still stands on yesterday's count instead of
     * resetting to zero at midnight.
     */
    function calculateCurrentStreak(history, today = new Date()) {
        let cursor = startOfDay(today);

        if (!hasAnyCompletion(history, dateKey(cursor))) {
            cursor = addDays(cursor, -1);
        }

        let streak = 0;

        while (hasAnyCompletion(history, dateKey(cursor))) {
            streak++;
            cursor = addDays(cursor, -1);
        }

        return streak;
    }

    function calculateBestStreak(history) {
        const dates = Object.keys(history)
            .filter((key) => hasAnyCompletion(history, key))
            .sort();

        if (!dates.length) {
            return 0;
        }

        let best = 1;
        let current = 1;

        for (let i = 1; i < dates.length; i++) {
            const previous = parseDate(dates[i - 1]);
            const currentDate = parseDate(dates[i]);
            const difference = Math.round((currentDate - previous) / 86400000);

            if (difference === 1) {
                current++;
                best = Math.max(best, current);
            } else {
                current = 1;
            }
        }

        return best;
    }

    /* -------------------------------------------------------
       Completion statistics
    ------------------------------------------------------- */

    function countCompletedOnDate(history, habits, key) {
        const day = history[key];
        if (!day) return 0;
        return habits.filter((habit) => day[habit.id]).length;
    }

    function getTrackedDays(history) {
        return Object.keys(history).filter((key) =>
            hasAnyCompletion(history, key),
        ).length;
    }

    /**
     * Overall completion stats. Denominator per habit starts at the habit's
     * createdAt and never includes future dates.
     */
    function getCompletionStats(habits, history, today = new Date()) {
        if (!habits.length) {
            return { total: 0, completed: 0, rate: 0 };
        }

        const todayKey = dateKey(today);
        let total = 0;
        let completed = 0;

        Object.keys(history).forEach((date) => {
            if (date > todayKey) return;

            habits.forEach((habit) => {
                const createdKey = habit.createdAt
                    ? dateKey(new Date(habit.createdAt))
                    : null;
                if (createdKey && date < createdKey) return;

                total++;

                if (history[date] && history[date][habit.id]) {
                    completed++;
                }
            });
        });

        return {
            total,
            completed,
            rate: total ? Math.round((completed / total) * 100) : 0,
        };
    }

    /** Completion rate over explicit dates, excluding future/pre-creation days. */
    function calculateRateForDates(habits, history, dates, today = new Date()) {
        if (!habits.length) return 0;

        const todayKey = dateKey(today);
        let completed = 0;
        let possible = 0;

        dates.forEach((key) => {
            if (key > todayKey) return;

            habits.forEach((habit) => {
                const createdKey = habit.createdAt
                    ? dateKey(new Date(habit.createdAt))
                    : null;
                if (createdKey && key < createdKey) return;

                possible++;

                if (history[key] && history[key][habit.id]) {
                    completed++;
                }
            });
        });

        return possible ? Math.round((completed / possible) * 100) : 0;
    }

    /**
     * Weekly summary up to and including `today`.
     * Returns { completed, total, percentage, daily: [{date, count}], best }.
     */
    function getWeeklySummary(habits, history, weekStart, today = new Date()) {
        const todayKey = dateKey(today);
        let completed = 0;
        let total = 0;
        const daily = [];

        for (let i = 0; i < 7; i++) {
            const date = addDays(weekStart, i);
            const key = dateKey(date);

            if (key > todayKey) continue;

            const count = countCompletedOnDate(history, habits, key);
            completed += count;
            total += habits.length;
            daily.push({ date, count });
        }

        const percentage = total ? Math.round((completed / total) * 100) : 0;

        const best = daily.length
            ? daily.reduce(
                  (bestDay, item) =>
                      item.count > bestDay.count ? item : bestDay,
                  daily[0],
              )
            : null;

        return { completed, total, percentage, daily, best };
    }

    /* -------------------------------------------------------
       Weekly targets (habit.target = check-ins required per week)
    ------------------------------------------------------- */

    function getWeeklyTargetProgress(
        habit,
        history,
        weekStart,
        today = new Date(),
    ) {
        const target = Math.max(1, Number(habit.target) || 7);
        const todayKey = dateKey(today);
        let completed = 0;

        for (let i = 0; i < 7; i++) {
            const key = dateKey(addDays(weekStart, i));
            if (key > todayKey) break;
            if (history[key] && history[key][habit.id]) completed++;
        }

        return {
            completed,
            target,
            remaining: Math.max(0, target - completed),
            onTrack: completed >= target,
        };
    }

    /* -------------------------------------------------------
       Backup validation
    ------------------------------------------------------- */

    function validateBackup(data, currentMajor = 2) {
        if (!data || typeof data !== "object" || Array.isArray(data)) {
            return { ok: false, error: "Invalid backup." };
        }

        const hasKnownKey =
            "habits" in data ||
            "history" in data ||
            "settings" in data ||
            "goals" in data;

        if (!hasKnownKey) {
            return { ok: false, error: "Unrecognized backup format." };
        }

        const major = parseInt(String(data.version ?? "0").split(".")[0], 10);
        if (Number.isFinite(major) && major > currentMajor) {
            return {
                ok: false,
                error: "Backup was created by a newer version of HabitFlow.",
            };
        }

        return { ok: true, error: null };
    }

    return {
        dateKey,
        parseDate,
        startOfDay,
        isSameDay,
        daysInMonth,
        addDays,
        startOfWeek,
        formatDate,
        formatMonth,
        escapeHTML,
        clone,
        normalizeHabits,
        normalizeHistory,
        normalizeGoals,
        mergeSettings,
        hasAnyCompletion,
        calculateCurrentStreak,
        calculateBestStreak,
        countCompletedOnDate,
        getTrackedDays,
        getCompletionStats,
        calculateRateForDates,
        getWeeklySummary,
        getWeeklyTargetProgress,
        validateBackup,
    };
});
