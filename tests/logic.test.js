"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");

const logic = require("../monster/src/logic.js");

/* -------------------------------------------------------
   Dates
------------------------------------------------------- */

test("dateKey formats YYYY-MM-DD with zero padding", () => {
    assert.equal(logic.dateKey(new Date(2026, 0, 5)), "2026-01-05");
    assert.equal(logic.dateKey(new Date(2026, 11, 31)), "2026-12-31");
});

test("parseDate round-trips dateKey", () => {
    const key = "2026-03-09";
    assert.equal(logic.dateKey(logic.parseDate(key)), key);
});

test("addDays crosses month and year boundaries", () => {
    assert.equal(
        logic.dateKey(logic.addDays(new Date(2026, 0, 31), 1)),
        "2026-02-01",
    );
    assert.equal(
        logic.dateKey(logic.addDays(new Date(2026, 11, 31), 1)),
        "2027-01-01",
    );
    assert.equal(
        logic.dateKey(logic.addDays(new Date(2026, 2, 1), -1)),
        "2026-02-28",
    );
});

test("startOfWeek respects monday vs sunday", () => {
    // 2026-12-05 is a Saturday.
    const saturday = new Date(2026, 11, 5);
    assert.equal(
        logic.dateKey(logic.startOfWeek(saturday, "monday")),
        "2026-11-30",
    );
    assert.equal(
        logic.dateKey(logic.startOfWeek(saturday, "sunday")),
        "2026-11-29",
    );
});

test("startOfWeek on a week-start day returns the same day", () => {
    const monday = new Date(2026, 11, 7);
    assert.equal(
        logic.dateKey(logic.startOfWeek(monday, "monday")),
        "2026-12-07",
    );
    const sunday = new Date(2026, 11, 6);
    assert.equal(
        logic.dateKey(logic.startOfWeek(sunday, "sunday")),
        "2026-12-06",
    );
});

test("daysInMonth handles leap years", () => {
    assert.equal(logic.daysInMonth(2024, 1), 29);
    assert.equal(logic.daysInMonth(2026, 1), 28);
    assert.equal(logic.daysInMonth(2026, 0), 31);
});

/* -------------------------------------------------------
   escapeHTML
------------------------------------------------------- */

test("escapeHTML escapes all five dangerous characters", () => {
    assert.equal(
        logic.escapeHTML(`<img src=x onerror="alert('1')">&`),
        "&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;",
    );
});

test("escapeHTML handles null/undefined without throwing", () => {
    assert.equal(logic.escapeHTML(null), "");
    assert.equal(logic.escapeHTML(undefined), "");
    assert.equal(logic.escapeHTML(0), "0");
});

/* -------------------------------------------------------
   Streaks
------------------------------------------------------- */

function historyWithDates(...keys) {
    const history = {};
    keys.forEach((key) => {
        history[key] = { h1: true };
    });
    return history;
}

test("current streak counts consecutive days ending today", () => {
    const today = new Date(2026, 11, 5);
    const history = historyWithDates("2026-12-05", "2026-12-04", "2026-12-03");
    assert.equal(logic.calculateCurrentStreak(history, today), 3);
});

test("current streak has grace: today not checked yet counts yesterday", () => {
    const today = new Date(2026, 11, 5);
    // Today empty, but yesterday + day before are done — streak must NOT be 0.
    const history = historyWithDates("2026-12-04", "2026-12-03");
    assert.equal(logic.calculateCurrentStreak(history, today), 2);
});

test("current streak is 0 when yesterday is also empty", () => {
    const today = new Date(2026, 11, 5);
    const history = historyWithDates("2026-12-02");
    assert.equal(logic.calculateCurrentStreak(history, today), 0);
});

test("current streak with empty history is 0", () => {
    assert.equal(logic.calculateCurrentStreak({}, new Date(2026, 11, 5)), 0);
});

test("best streak finds the longest run across gaps", () => {
    const history = historyWithDates(
        "2026-12-01",
        "2026-12-02",
        "2026-12-03", // run of 3
        "2026-12-05", // gap (Dec 4 missing)
        "2026-12-06",
        "2026-12-07",
        "2026-12-08",
        "2026-12-09",
        "2026-12-10", // run of 6
    );
    assert.equal(logic.calculateBestStreak(history), 6);
});

test("best streak of single day is 1", () => {
    assert.equal(logic.calculateBestStreak(historyWithDates("2026-12-01")), 1);
});

test("best streak of empty history is 0", () => {
    assert.equal(logic.calculateBestStreak({}), 0);
});

/* -------------------------------------------------------
   Completion stats
------------------------------------------------------- */

test("getCompletionStats excludes future dates from denominator", () => {
    const today = new Date(2026, 11, 5);
    const habits = [{ id: "h1", createdAt: new Date(2026, 0, 1).getTime() }];
    const history = {
        "2026-12-04": { h1: true },
        "2026-12-10": { h1: true }, // future — must not count
    };
    const stats = logic.getCompletionStats(habits, history, today);
    assert.equal(stats.total, 1);
    assert.equal(stats.completed, 1);
    assert.equal(stats.rate, 100);
});

test("getCompletionStats excludes dates before habit createdAt", () => {
    const today = new Date(2026, 11, 5);
    const habits = [{ id: "h1", createdAt: new Date(2026, 11, 1).getTime() }];
    const history = {
        "2026-11-30": { h1: true }, // before creation — excluded
        "2026-12-04": { h1: true },
    };
    const stats = logic.getCompletionStats(habits, history, today);
    assert.equal(stats.total, 1);
    assert.equal(stats.completed, 1);
});

test("getCompletionStats with no habits returns zeros", () => {
    const stats = logic.getCompletionStats([], { "2026-12-01": { h: true } });
    assert.deepEqual(stats, { total: 0, completed: 0, rate: 0 });
});

test("calculateRateForDates skips future dates", () => {
    const today = new Date(2026, 11, 5);
    const habits = [{ id: "h1", createdAt: new Date(2026, 0, 1).getTime() }];
    const history = { "2026-12-04": { h1: true } };
    const dates = ["2026-12-04", "2026-12-05", "2026-12-06"];
    // Only 12-04 and 12-05 are <= today; 12-04 done → 50%
    assert.equal(
        logic.calculateRateForDates(habits, history, dates, today),
        50,
    );
});

test("calculateRateForDates with all-future dates returns 0 (no div by zero)", () => {
    const habits = [{ id: "h1", createdAt: new Date(2026, 0, 1).getTime() }];
    assert.equal(
        logic.calculateRateForDates(
            habits,
            {},
            ["2027-01-01"],
            new Date(2026, 11, 5),
        ),
        0,
    );
});

/* -------------------------------------------------------
   Weekly summary
------------------------------------------------------- */

test("getWeeklySummary ignores future days in the week", () => {
    const habits = [{ id: "h1", createdAt: new Date(2026, 0, 1).getTime() }];
    // Week Mon 2026-11-30 .. Sun 2026-12-06, today Wed 2026-12-02.
    const weekStart = new Date(2026, 10, 30); // month index 10 = November
    const today = new Date(2026, 11, 2); // month index 11 = December
    const history = {
        "2026-11-30": { h1: true },
        "2026-12-01": { h1: true },
        "2026-12-02": { h1: true },
    };
    const summary = logic.getWeeklySummary(habits, history, weekStart, today);
    // 3 days counted (Mon–Wed), all completed.
    assert.equal(summary.total, 3);
    assert.equal(summary.completed, 3);
    assert.equal(summary.percentage, 100);
    assert.equal(summary.daily.length, 3);
    assert.ok(summary.best);
});

test("getWeeklySummary before any day of the week elapsed is safe", () => {
    const habits = [{ id: "h1" }];
    const summary = logic.getWeeklySummary(
        habits,
        {},
        new Date(2026, 11, 30), // Dec 30 week start
        new Date(2026, 11, 29), // Dec 29, the day before
    );
    // today < weekStart → nothing counted
    assert.equal(summary.total, 0);
    assert.equal(summary.percentage, 0);
    assert.equal(summary.best, null);
});

/* -------------------------------------------------------
   Weekly targets
------------------------------------------------------- */

test("getWeeklyTargetProgress counts this week's check-ins vs target", () => {
    const habit = { id: "h1", target: 5 };
    const weekStart = new Date(2026, 10, 30); // Mon 2026-11-30
    const today = new Date(2026, 11, 3); // Thu 2026-12-03
    const history = {
        "2026-11-30": { h1: true },
        "2026-12-01": { h1: true },
        "2026-12-02": { h1: true },
    };
    const progress = logic.getWeeklyTargetProgress(
        habit,
        history,
        weekStart,
        today,
    );
    assert.equal(progress.completed, 3);
    assert.equal(progress.target, 5);
    assert.equal(progress.remaining, 2);
    assert.equal(progress.onTrack, false);
});

test("getWeeklyTargetProgress marks onTrack when target reached", () => {
    const habit = { id: "h1", target: 2 };
    const weekStart = new Date(2026, 10, 30);
    const today = new Date(2026, 11, 3);
    const history = {
        "2026-11-30": { h1: true },
        "2026-12-01": { h1: true },
    };
    const progress = logic.getWeeklyTargetProgress(
        habit,
        history,
        weekStart,
        today,
    );
    assert.equal(progress.onTrack, true);
    assert.equal(progress.remaining, 0);
});

test("getWeeklyTargetProgress does not count last week's check-ins", () => {
    const habit = { id: "h1", target: 5 };
    const weekStart = new Date(2026, 10, 30);
    const today = new Date(2026, 11, 3);
    const history = { "2026-11-29": { h1: true } }; // Sunday before weekStart
    const progress = logic.getWeeklyTargetProgress(
        habit,
        history,
        weekStart,
        today,
    );
    assert.equal(progress.completed, 0);
});

/* -------------------------------------------------------
   Normalization
------------------------------------------------------- */

test("normalizeHabits replaces non-array input with fallback", () => {
    const fallback = [{ id: "x", name: "X" }];
    assert.deepEqual(logic.normalizeHabits("junk", fallback, []), fallback);
});

test("normalizeHabits fills defaults and clamps target", () => {
    const out = logic.normalizeHabits(
        [{ name: "Run", target: -3, frequency: "sometimes", category: "Nope" }],
        [],
        ["Fitness"],
        1700000000000,
    );
    assert.equal(out[0].target, 1);
    assert.equal(out[0].frequency, "weekly");
    assert.equal(out[0].category, "Other");
    assert.equal(out[0].createdAt, 1700000000000);
    assert.ok(out[0].id);
});

test("normalizeHistory coerces values to booleans and drops garbage", () => {
    const out = logic.normalizeHistory({
        "2026-12-01": { h1: 1, h2: 0 },
        "2026-12-02": "not-an-object",
        bad: null,
    });
    assert.deepEqual(out, { "2026-12-01": { h1: true, h2: false } });
});

test("normalizeGoals clamps target/progress", () => {
    const out = logic.normalizeGoals(
        [{ name: "G", target: 0, progress: -5, completed: 1 }],
        1700000000000,
    );
    assert.equal(out[0].target, 1);
    assert.equal(out[0].progress, 0);
    assert.equal(out[0].completed, true);
});

test("mergeSettings deep-merges profile and dashboardSections", () => {
    const defaults = {
        theme: "light",
        profile: { name: "A", bio: "x" },
        dashboardSections: { weeklySummary: true, quickActions: true },
    };
    const merged = logic.mergeSettings(defaults, {
        theme: "dark",
        profile: { name: "B" },
        dashboardSections: { weeklySummary: false },
    });
    assert.equal(merged.theme, "dark");
    assert.equal(merged.profile.name, "B");
    assert.equal(merged.profile.bio, "x"); // preserved
    assert.equal(merged.dashboardSections.weeklySummary, false);
    assert.equal(merged.dashboardSections.quickActions, true); // preserved
});

test("mergeSettings with undefined incoming returns defaults copy", () => {
    const defaults = { theme: "light", profile: { name: "A" } };
    const merged = logic.mergeSettings(defaults, undefined);
    assert.equal(merged.theme, "light");
    assert.notEqual(merged, defaults);
});

/* -------------------------------------------------------
   Backup validation
------------------------------------------------------- */

test("validateBackup rejects non-objects and arrays", () => {
    assert.equal(logic.validateBackup(null).ok, false);
    assert.equal(logic.validateBackup("str").ok, false);
    assert.equal(logic.validateBackup([1, 2]).ok, false);
});

test("validateBackup rejects payloads with no known keys", () => {
    assert.equal(logic.validateBackup({ foo: 1 }).ok, false);
});

test("validateBackup rejects backups from a newer major version", () => {
    assert.equal(
        logic.validateBackup({ version: "3.0.0", habits: [] }, 2).ok,
        false,
    );
    assert.equal(logic.validateBackup({ version: 9, habits: [] }, 2).ok, false);
});

test("validateBackup accepts current and older versions", () => {
    assert.equal(
        logic.validateBackup({ version: "2.0.0", habits: [] }, 2).ok,
        true,
    );
    assert.equal(
        logic.validateBackup({ version: "1.4.2", habits: [] }, 2).ok,
        true,
    );
    assert.equal(logic.validateBackup({ habits: [] }, 2).ok, true);
});
