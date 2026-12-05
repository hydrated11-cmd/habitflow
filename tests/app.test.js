"use strict";

/**
 * Integration walkthrough — boots the real app (index.html + all scripts)
 * inside jsdom and exercises the user-facing flows end to end:
 *
 *   1. boot + dashboard render (profile, habit list, nav a11y)
 *   2. complete a habit → toast + Undo
 *   3. keyboard shortcuts (n / Esc / 1-5)
 *   4. calendar page + 26-week contribution heatmap
 *   5. theme switch writes html[data-theme] + localStorage
 *   6. statistics page renders three charts, daily chart has 30 points
 *   7. weekly target badges (3/5 this week)
 *   8. future dates cannot be checked off
 *   9. export produces a valid backup blob
 *  10. import flow: validation → confirm dialog → data replaced
 *
 * This is the automated equivalent of the manual browser walkthrough.
 * It runs headless (jsdom), so canvas rendering and real network/PWA
 * behaviour are out of scope — those are covered by the static smoke
 * checks (all assets serve, SW shell files exist, manifest parses).
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const MONSTER = path.join(__dirname, "..", "monster");

const APP_SCRIPTS = [
    "src/logic.js",
    "src/state.js",
    "src/renderer.js",
    "src/utils.js",
    "src/storage.js",
    "src/events.js",
    "src/navigation.js",
    "script.js",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(predicate, { timeout = 2000, interval = 10 } = {}) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        if (predicate()) return true;
        await sleep(interval);
    }
    return predicate();
}

/**
 * Boot the app exactly like a browser would: parse index.html (scripts
 * stripped — we eval them in dependency order), then jsdom fires
 * DOMContentLoaded asynchronously, which runs init() once.
 */
async function bootApp() {
    let html = fs.readFileSync(path.join(MONSTER, "index.html"), "utf8");
    html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    // No external fetches in tests — drop the Google Fonts links.
    html = html.replace(/<link\b[^>]*fonts\.(googleapis|gstatic)[^>]*>/gi, "");

    const consoleErrors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on("jsdomError", (error) => {
        const message = String(error && error.message);
        // jsdom's CSS parser predates color-mix()/modern syntax — noise, not app errors.
        if (message.includes("Could not parse CSS")) return;
        if (message.includes("Not implemented: navigation")) return;
        consoleErrors.push(message);
    });
    virtualConsole.on("error", (...args) => {
        consoleErrors.push(args.join(" "));
    });

    const dom = new JSDOM(html, {
        url: "http://localhost/",
        runScripts: "dangerously",
        pretendToBeVisual: true,
        virtualConsole,
    });

    const { window } = dom;
    window.localStorage.clear();

    // --- Environment stubs for APIs jsdom lacks ---
    window.matchMedia = (query) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        dispatchEvent() {
            return false;
        },
    });

    window.HTMLCanvasElement.prototype.getContext = function getContext() {
        return { canvas: this };
    };

    const createdCharts = [];
    window.Chart = class Chart {
        constructor(ctx, config) {
            this.ctx = ctx;
            this.config = config;
            createdCharts.push(config);
        }
        destroy() {}
        update() {}
    };

    const exportedBlobs = [];
    window.URL.createObjectURL = (blob) => {
        exportedBlobs.push(blob);
        return "http://localhost/__export_mock__";
    };
    window.URL.revokeObjectURL = () => {};

    // --- Load the app ---
    for (const rel of APP_SCRIPTS) {
        const code = fs.readFileSync(path.join(MONSTER, rel), "utf8");
        window.eval(code);
    }

    // jsDOM fires DOMContentLoaded asynchronously after construction;
    // init() (registered during eval) runs exactly once when it lands.
    await new Promise((resolve) => {
        window.document.addEventListener("DOMContentLoaded", () => resolve(), {
            once: true,
        });
    });
    await sleep(30); // let renderApp + rAF settle

    return { dom, window, createdCharts, exportedBlobs, consoleErrors };
}

async function withApp(fn) {
    const app = await bootApp();
    try {
        await fn(app);
    } finally {
        app.window.close();
    }
}

function todayKey(window) {
    const d = new window.Date();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${mm}-${dd}`;
}

function historyStore(window) {
    return JSON.parse(window.localStorage.getItem("ht_history_v1")) || {};
}

/* =========================================================
   1 — BOOT
========================================================= */

test("boots and renders the dashboard", async () => {
    await withApp(async ({ window, consoleErrors }) => {
        const doc = window.document;

        // Profile rendered from settings (not the old hardcoded value)
        const greeting = doc.querySelector("[data-greeting]");
        assert.ok(greeting, "greeting element exists");
        assert.match(greeting.textContent, /, Friend 👋$/u);

        const sidebarName = doc.querySelector(".profile-info strong");
        assert.equal(sidebarName.textContent, "Friend");

        // Today list shows every default habit
        const rows = doc.querySelectorAll("[data-today-list] .today-habit");
        assert.equal(rows.length, 8);

        assert.equal(
            doc.getElementById("todayCompletedCount").textContent,
            "0",
        );
        assert.equal(doc.getElementById("todayTotalCount").textContent, "8");

        // Active nav item advertises its state to screen readers
        const active = doc.querySelector('.nav-item[aria-current="page"]');
        assert.ok(active, "active nav item has aria-current=page");
        assert.equal(active.dataset.page, "dashboard");

        assert.deepEqual(consoleErrors, [], "no console errors during boot");
    });
});

/* =========================================================
   2 — COMPLETE + UNDO
========================================================= */

test("completing a habit updates storage, shows Undo, and Undo reverts", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        const toggle = doc.querySelector("[data-today-list] .today-toggle");
        assert.ok(toggle, "today toggle exists");
        const habitId = toggle.dataset.habitId;
        const key = toggle.dataset.date;
        assert.equal(key, todayKey(window));

        toggle.click();
        await sleep(30); // rAF for toast .show class

        // Storage updated
        assert.equal(historyStore(window)[key][habitId], true);

        // Count incremented
        assert.equal(
            doc.getElementById("todayCompletedCount").textContent,
            "1",
        );

        // Completion toast with Undo
        const toast = doc.querySelector(".toast.success");
        assert.ok(toast, "completion toast shown");
        assert.match(toast.textContent, /completed/u);
        const undo = toast.querySelector(".toast-action");
        assert.ok(undo, "undo button present");
        assert.equal(undo.textContent, "Undo");

        // Undo reverts storage + UI
        undo.click();
        await sleep(30);
        assert.equal(Boolean(historyStore(window)[key][habitId]), false);
        assert.equal(
            doc.getElementById("todayCompletedCount").textContent,
            "0",
        );
    });
});

/* =========================================================
   3 — KEYBOARD SHORTCUTS
========================================================= */

test("keyboard shortcuts open the habit modal, Escape closes, 1-5 navigate", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;
        const key = (k, target) =>
            (target || doc.body).dispatchEvent(
                new window.KeyboardEvent("keydown", {
                    key: k,
                    bubbles: true,
                    cancelable: true,
                }),
            );

        // n → new habit modal
        key("n");
        assert.equal(doc.getElementById("habitModal").hidden, false);

        // While a modal is open, page shortcuts must NOT navigate
        key("2");
        assert.ok(
            doc
                .querySelector('.page[data-page-view="dashboard"]')
                .classList.contains("active"),
            "navigation suppressed while modal open",
        );

        // Escape → closed
        key("Escape");
        assert.equal(doc.getElementById("habitModal").hidden, true);

        // 2 → calendar, 5 → settings, 1 → back to dashboard
        key("2");
        assert.ok(
            doc
                .querySelector('.page[data-page-view="calendar"]')
                .classList.contains("active"),
        );
        key("5");
        assert.ok(
            doc
                .querySelector('.page[data-page-view="settings"]')
                .classList.contains("active"),
        );
        key("1");
        assert.ok(
            doc
                .querySelector('.page[data-page-view="dashboard"]')
                .classList.contains("active"),
        );
    });
});

/* =========================================================
   4 — CALENDAR + HEATMAP
========================================================= */

test("calendar page renders the month grid and a 26-week heatmap", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        doc.querySelector('.nav-item[data-page="calendar"]').click();
        await sleep(30);

        assert.ok(
            doc.getElementById("calendarMonthTitle").textContent.trim().length >
                0,
        );

        // 26 columns × 7 rows = 182 cells (legend excluded by scoping)
        const cells = doc.querySelectorAll(
            "#contributionHeatmap .heatmap-cell",
        );
        assert.equal(cells.length, 26 * 7);

        // Today's column has real counts, future cells are dashed/empty
        const today = todayKey(window);
        const titled = [...cells].filter(
            (c) => c.title && c.title.startsWith(today),
        );
        assert.equal(
            titled.length,
            1,
            "exactly one cell is labelled with today",
        );
        assert.match(titled[0].title, /check-in/u);

        // Summary line present
        assert.match(
            doc.getElementById("heatmapTotal").textContent,
            /check-ins/u,
        );
    });
});

/* =========================================================
   5 — THEME SWITCH
========================================================= */

test("switching theme updates html[data-theme], the .active swatch, and storage", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        doc.querySelector('.nav-item[data-page="settings"]').click();
        await sleep(30);

        const dark = doc.querySelector(
            '#themeSelector [data-theme-value="dark"]',
        );
        assert.ok(dark, "dark theme swatch exists");
        dark.click();
        await sleep(30);

        assert.equal(doc.documentElement.dataset.theme, "dark");
        assert.ok(
            dark.classList.contains("active"),
            "clicked swatch marked active",
        );
        assert.equal(
            JSON.parse(window.localStorage.getItem("ht_settings_v1")).theme,
            "dark",
        );

        // System theme: selectable in BOTH pickers and resolved against
        // the OS preference (stubbed to light in this environment).
        const system = doc.querySelector(
            '#themeSelector [data-theme-value="system"]',
        );
        assert.ok(system, "system swatch exists in segmented picker");
        system.click();
        await sleep(30);

        assert.equal(
            JSON.parse(window.localStorage.getItem("ht_settings_v1")).theme,
            "system",
        );
        assert.ok(system.classList.contains("active"), "system swatch active");
        assert.equal(
            doc.documentElement.dataset.theme,
            "light",
            "resolved via matchMedia",
        );

        const select = doc.querySelector('select[data-setting="theme"]');
        assert.ok(select, "theme select exists");
        assert.equal(select.value, "system", "select synced to system");
        assert.ok(
            [...select.options].some((o) => o.value === "amoled"),
            "select offers AMOLED",
        );
        assert.ok(
            [...select.options].some((o) => o.value === "system"),
            "select offers System",
        );
    });
});

/* =========================================================
   6 — STATISTICS CHARTS
========================================================= */

test("statistics page creates three charts and the daily chart plots 30 days", async () => {
    await withApp(async ({ window, createdCharts }) => {
        const doc = window.document;

        doc.querySelector('.nav-item[data-page="statistics"]').click();
        await sleep(50);

        assert.equal(
            createdCharts.length,
            3,
            "daily + weekly + monthly charts",
        );

        // Panel is labelled "Last 30 days" — must render 30 points (was 7).
        const daily = createdCharts[0];
        assert.equal(daily.data.labels.length, 30);
        assert.equal(daily.data.datasets[0].data.length, 30);

        // Target-aware habit performance: every row carries an
        // "on track" / "behind" status chip (P4.1).
        const rows = doc.querySelectorAll(
            "#habitPerformanceList .performance-row",
        );
        assert.equal(rows.length, 8, "one performance row per habit");
        for (const row of rows) {
            const chip = row.querySelector(".performance-status");
            assert.ok(chip, "row has a status chip");
            assert.match(chip.textContent, /^(on track|behind)$/u);
            assert.ok(
                chip.classList.contains("on-track") ||
                    chip.classList.contains("behind"),
                "chip styled by status",
            );
            assert.match(chip.title, /\d+\/\d+ check-ins this week/u);
        }
    });
});

/* =========================================================
   7 — WEEKLY TARGET BADGES
========================================================= */

test("habit rows show weekly target badges against habit.target", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        const badges = doc.querySelectorAll(
            "[data-today-list] .weekly-target-badge, [data-habit-tracker] .weekly-target-badge",
        );
        assert.ok(badges.length > 0, "at least one badge rendered");

        for (const badge of badges) {
            assert.match(
                badge.textContent,
                /\d+\s*\/\s*\d+/u,
                "badge shows N/M",
            );
        }

        // Badges are target-aware: text always resolves to N/M with M >= 1
        for (const badge of badges) {
            const [, target] = badge.textContent.match(/\d+\s*\/\s*(\d+)/u);
            assert.ok(Number(target) >= 1, "target at least 1");
        }
    });
});

/* =========================================================
   8 — FUTURE DATE GUARD
========================================================= */

test("future dates cannot be checked off", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        const futureBtn = [...doc.querySelectorAll(".habit-day")].find(
            (button) => button.dataset.date > todayKey(window),
        );

        if (!futureBtn) {
            // Running on the last day of a month — no future cell this month.
            return;
        }

        const date = futureBtn.dataset.date;
        futureBtn.click();
        await sleep(30);

        const history = historyStore(window);
        assert.ok(
            !history[date],
            "no history entry created for the future date",
        );

        const toast = doc.querySelector(".toast");
        assert.ok(toast, "guard toast shown");
        assert.match(toast.textContent, /future date/u);
    });
});

/* =========================================================
   9 — EXPORT
========================================================= */

test("export produces a valid versioned backup blob", async () => {
    await withApp(async ({ window, exportedBlobs }) => {
        const doc = window.document;

        const button = doc.querySelector('[data-action="export-data"]');
        assert.ok(button, "export button exists");
        button.click();

        assert.equal(exportedBlobs.length, 1, "one blob exported");

        const text = await new Promise((resolve, reject) => {
            const reader = new window.FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsText(exportedBlobs[0]);
        });

        const backup = JSON.parse(text);
        assert.equal(backup.version, "2.0.0");
        assert.ok(Array.isArray(backup.habits) && backup.habits.length === 8);
        assert.ok(backup.history && typeof backup.history === "object");
        assert.ok(backup.settings && backup.settings.theme);
        assert.ok(Array.isArray(backup.goals));
    });
});

/* =========================================================
   10 — IMPORT (validation → confirm → apply)
========================================================= */

test("import asks for confirmation and replaces data on accept", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        const backup = {
            version: "2.0.0",
            habits: [
                {
                    id: "imported-habit",
                    name: "Imported habit",
                    icon: "⭐",
                    category: "Other",
                    target: 1,
                    frequency: "daily",
                    createdAt: Date.now(),
                },
            ],
            history: {},
            settings: { theme: "amoled" },
            goals: [],
        };

        // Real flow: clicking Import binds the change listener, then the
        // file dialog opens. Mirror that here.
        const importButton = doc.querySelector('[data-action="import-data"]');
        assert.ok(importButton, "import button exists");
        importButton.click();

        const input = doc.getElementById("importFileInput");
        assert.equal(input.dataset.importBound, "1", "change listener bound");

        const file = new window.File([JSON.stringify(backup)], "backup.json", {
            type: "application/json",
        });
        Object.defineProperty(input, "files", {
            value: [file],
            configurable: true,
        });

        input.dispatchEvent(new window.Event("change", { bubbles: true }));

        // Confirm dialog must appear before anything is replaced
        const appeared = await waitFor(
            () => doc.getElementById("confirmModal").hidden === false,
        );
        assert.ok(appeared, "confirm dialog shown");
        assert.equal(
            doc.getElementById("habitModal").hidden,
            true,
            "habits untouched so far",
        );

        doc.getElementById("confirmActionBtn").click();

        const imported = await waitFor(() => {
            const raw = window.localStorage.getItem("ht_habits_v1");
            if (!raw) return false;
            const habits = JSON.parse(raw);
            return habits.length === 1 && habits[0].name === "Imported habit";
        });
        assert.ok(imported, "habits replaced after confirmation");

        // Settings deep-merged, not clobbered
        const settings = JSON.parse(
            window.localStorage.getItem("ht_settings_v1"),
        );
        assert.equal(settings.theme, "amoled");
        assert.ok(settings.profile, "profile preserved through import merge");

        // Success toast
        const shown = await waitFor(() =>
            [...doc.querySelectorAll(".toast")].some((t) =>
                /imported successfully/u.test(t.textContent),
            ),
        );
        assert.ok(shown, "success toast shown");
    });
});

/* =========================================================
   11 — HABIT EDIT / DELETE (regression: edit path was
   unreachable — no button ever emitted data-action="edit-habit")
========================================================= */

test("habits can be edited and deleted through the UI", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        // Every habit row now offers an edit affordance…
        const editButtons = doc.querySelectorAll('[data-action="edit-habit"]');
        assert.ok(
            editButtons.length >= 8,
            `edit buttons rendered (found ${editButtons.length})`,
        );

        // …which opens the modal in edit mode with delete available.
        editButtons[0].click();
        await sleep(20);

        const modal = doc.getElementById("habitModal");
        assert.equal(modal.hidden, false, "edit modal opens");
        assert.equal(
            doc.getElementById("habitModalTitle").textContent,
            "Edit Habit",
        );

        const deleteBtn = doc.getElementById("deleteHabitBtn");
        assert.equal(deleteBtn.hidden, false, "delete visible in edit mode");

        // Cancel closes without touching data.
        doc.getElementById("cancelHabitBtn").click();
        await sleep(20);
        assert.equal(modal.hidden, true);
        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            8,
            "habit intact after cancel",
        );

        // Delete honors confirmBeforeDeleting (default: on).
        editButtons[0].click();
        await sleep(20);
        deleteBtn.click();
        await sleep(20);

        const confirm = doc.getElementById("confirmModal");
        assert.equal(confirm.hidden, false, "confirm dialog shown");

        doc.getElementById("cancelConfirmBtn").click();
        await sleep(20);
        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            8,
            "cancel keeps the habit",
        );

        // Accept removes it from UI and storage.
        deleteBtn.click();
        await sleep(20);
        doc.getElementById("confirmActionBtn").click();
        await sleep(40);

        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            7,
            "habit deleted after confirmation",
        );
        const saved = JSON.parse(window.localStorage.getItem("ht_habits_v1"));
        assert.equal(saved.length, 7, "deletion persisted");
        assert.ok(
            !saved.some((h) => h.id === editButtons[0].dataset.id),
            "the edited habit specifically removed",
        );
    });
});

/* =========================================================
   12 — DASHBOARD SECTION TOGGLES (finding #3)
========================================================= */

test("dashboard section toggles hide and show panels", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        doc.querySelector('.nav-item[data-page="settings"]').click();
        await sleep(30);

        const toggle = doc.querySelector(
            '[data-setting="dashboard.quickActions"]',
        );
        assert.ok(toggle, "quickActions switch exists");

        // Uncheck → panel hidden on the dashboard, setting persisted.
        toggle.click();
        await sleep(40);

        const stored = JSON.parse(
            window.localStorage.getItem("ht_settings_v1"),
        );
        assert.equal(stored.dashboardSections.quickActions, false);

        doc.querySelector('.nav-item[data-page="dashboard"]').click();
        await sleep(30);
        const panel = doc.querySelector('[data-section="quickActions"]');
        assert.equal(panel.hidden, true, "panel hidden after unchecking");

        // Re-check → panel back.
        doc.querySelector('.nav-item[data-page="settings"]').click();
        await sleep(30);
        doc.querySelector('[data-setting="dashboard.quickActions"]').click();
        await sleep(40);

        doc.querySelector('.nav-item[data-page="dashboard"]').click();
        await sleep(30);
        assert.equal(panel.hidden, false, "panel visible after re-checking");
    });
});

/* =========================================================
   13 — MULTI-TAB SYNC (finding #6)
========================================================= */

test("a storage event from another tab reloads the dashboard", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            8,
        );

        // Another tab replaces the habit list with just two habits.
        const otherTab = [
            {
                id: "tab-habit-a",
                name: "From other tab A",
                icon: "⭐",
                category: "Other",
                target: 1,
                frequency: "daily",
                createdAt: Date.now(),
            },
            {
                id: "tab-habit-b",
                name: "From other tab B",
                icon: "⭐",
                category: "Other",
                target: 1,
                frequency: "daily",
                createdAt: Date.now(),
            },
        ];
        window.localStorage.setItem("ht_habits_v1", JSON.stringify(otherTab));
        window.dispatchEvent(
            new window.StorageEvent("storage", { key: "ht_habits_v1" }),
        );
        await sleep(40);

        const rows = doc.querySelectorAll("[data-today-list] .today-habit");
        assert.equal(rows.length, 2, "dashboard re-rendered from new data");
        assert.match(rows[0].textContent, /From other tab/u);
    });
});

/* =========================================================
   14 — SETTINGS HYGIENE (findings #11/#14/#15)
========================================================= */

test("settings page renders version, populates icon picker, menu aria toggles", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        doc.querySelector('.nav-item[data-page="settings"]').click();
        await sleep(30);

        // Version element driven by APP_VERSION (was a silent no-op).
        assert.equal(
            doc.querySelector("[data-app-version]").textContent,
            "2.0.0",
        );

        // Icon datalist filled from ICONS (was never populated).
        const icons = doc.querySelectorAll("#iconChoices option");
        assert.ok(
            icons.length >= 15,
            `icon datalist populated (${icons.length})`,
        );

        // Mobile menu button exposes expanded state (finding #15).
        const menuBtn = doc.getElementById("mobileMenuBtn");
        assert.equal(menuBtn.getAttribute("aria-expanded"), "false");
        menuBtn.click();
        await sleep(20);
        assert.equal(menuBtn.getAttribute("aria-expanded"), "true");
        menuBtn.click();
        await sleep(20);
        assert.equal(menuBtn.getAttribute("aria-expanded"), "false");
    });
});

/* =========================================================
   15 — CLEAR HISTORY (destructive, confirm-gated)
========================================================= */

test("clear history honors the confirm dialog", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        // Seed some history first.
        doc.querySelector("[data-today-list] .today-toggle").click();
        await sleep(30);
        const seeded = JSON.parse(window.localStorage.getItem("ht_history_v1"));
        assert.ok(seeded && Object.keys(seeded).length > 0, "history seeded");

        const btn = doc.getElementById("clearHistoryBtn");
        assert.ok(btn, "clear-history button exists");

        // Cancel keeps history.
        btn.click();
        await sleep(20);
        assert.equal(doc.getElementById("confirmModal").hidden, false);
        doc.getElementById("cancelConfirmBtn").click();
        await sleep(20);
        assert.ok(
            JSON.parse(window.localStorage.getItem("ht_history_v1")),
            "history kept after cancel",
        );

        // Accept wipes it.
        btn.click();
        await sleep(20);
        doc.getElementById("confirmActionBtn").click();
        await sleep(40);

        const after = JSON.parse(window.localStorage.getItem("ht_history_v1"));
        assert.deepEqual(after, {}, "history wiped");
        assert.ok(
            [...doc.querySelectorAll(".toast")].some((t) =>
                /history cleared/u.test(t.textContent),
            ),
            "confirmation toast shown",
        );
        // Habits untouched.
        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            8,
        );
    });
});

/* =========================================================
   16 — RESET TRACKER (destructive, confirm-gated)
========================================================= */

test("reset tracker honors the confirm dialog and restores defaults", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        // Seed history, then remove one habit so defaults differ from now.
        doc.querySelector("[data-today-list] .today-toggle").click();
        await sleep(30);
        const editBtn = doc.querySelector('[data-action="edit-habit"]');
        editBtn.click();
        await sleep(20);
        doc.getElementById("deleteHabitBtn").click();
        await sleep(20);
        doc.getElementById("confirmActionBtn").click();
        await sleep(40);
        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            7,
            "precondition: one habit deleted",
        );

        const btn = doc.getElementById("resetTrackerBtn");
        assert.ok(btn, "reset-tracker button exists");

        // Cancel changes nothing.
        btn.click();
        await sleep(20);
        doc.getElementById("cancelConfirmBtn").click();
        await sleep(20);
        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            7,
            "cancel keeps current data",
        );

        // Accept restores the eight default habits and clears history.
        btn.click();
        await sleep(20);
        doc.getElementById("confirmActionBtn").click();
        await sleep(40);

        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            8,
            "defaults restored",
        );
        assert.deepEqual(
            JSON.parse(window.localStorage.getItem("ht_history_v1")),
            {},
            "history cleared",
        );
        const habits = JSON.parse(window.localStorage.getItem("ht_habits_v1"));
        assert.equal(habits[0].id, "football-training", "default habits back");
        assert.ok(
            [...doc.querySelectorAll(".toast")].some((t) =>
                /reset successfully/u.test(t.textContent),
            ),
            "reset toast shown",
        );
    });
});

/* =========================================================
   17 — RESET APPEARANCE IS SCOPED (finding #10)
========================================================= */

test("reset appearance touches only appearance keys", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        doc.querySelector('.nav-item[data-page="settings"]').click();
        await sleep(30);

        // Change theme (appearance)…
        doc.querySelector('#themeSelector [data-theme-value="dark"]').click();
        await sleep(30);
        assert.equal(doc.documentElement.dataset.theme, "dark");

        // …and save a non-default profile name (not appearance).
        const nameInput = doc.getElementById("profileNameSetting");
        nameInput.value = "Keeper";
        doc.querySelector('[data-action="save-profile"]').click();
        await sleep(30);
        assert.equal(
            JSON.parse(window.localStorage.getItem("ht_settings_v1")).profile
                .name,
            "Keeper",
            "profile saved",
        );

        // Reset appearance.
        doc.getElementById("resetAppearanceBtn").click();
        await sleep(40);

        const settings = JSON.parse(
            window.localStorage.getItem("ht_settings_v1"),
        );
        assert.equal(settings.theme, "light", "theme reset to default");
        assert.equal(doc.documentElement.dataset.theme, "light");
        assert.equal(settings.profile.name, "Keeper", "profile preserved");
        assert.ok(
            [...doc.querySelectorAll(".toast")].some((t) =>
                /appearance settings reset/iu.test(t.textContent),
            ),
            "reset toast shown",
        );
    });
});

/* =========================================================
   18 — HABIT CREATE + EDIT-SAVE (CRUD completeness)
========================================================= */

test("habits can be created and renamed through the modal form", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        // CREATE
        doc.getElementById("heroAddHabitBtn").click();
        await sleep(20);

        const modal = doc.getElementById("habitModal");
        assert.equal(modal.hidden, false);
        assert.equal(
            doc.getElementById("habitModalTitle").textContent,
            "Add Habit",
        );

        doc.getElementById("habitNameInput").value = "Test new habit";
        doc.querySelector('#habitForm button[type="submit"]').click();
        await sleep(40);

        assert.equal(modal.hidden, true, "modal closed after save");
        assert.equal(
            doc.querySelectorAll("[data-today-list] .today-habit").length,
            9,
            "new habit rendered",
        );

        let saved = JSON.parse(window.localStorage.getItem("ht_habits_v1"));
        assert.equal(saved.length, 9, "new habit persisted");
        assert.equal(saved[8].name, "Test new habit");
        assert.match(
            doc.querySelectorAll("[data-today-list] .today-habit")[8]
                .textContent,
            /Test new habit/u,
        );

        // EDIT-SAVE (the newly created habit, pushed last)
        const edits = doc.querySelectorAll('[data-action="edit-habit"]');
        const target = edits[edits.length - 1];
        assert.equal(target.dataset.id, saved[8].id, "edit button targets it");

        target.click();
        await sleep(20);
        assert.equal(
            doc.getElementById("habitModalTitle").textContent,
            "Edit Habit",
        );

        doc.getElementById("habitNameInput").value = "Renamed habit";
        doc.querySelector('#habitForm button[type="submit"]').click();
        await sleep(40);

        saved = JSON.parse(window.localStorage.getItem("ht_habits_v1"));
        assert.equal(saved.length, 9, "edit does not duplicate");
        assert.equal(saved[8].name, "Renamed habit", "rename persisted");
        assert.match(
            doc.querySelectorAll("[data-today-list] .today-habit")[8]
                .textContent,
            /Renamed habit/u,
        );
    });
});

/* =========================================================
   19 — GOAL CREATE (goals had no integration coverage)
========================================================= */

test("goals can be created through the modal form", async () => {
    await withApp(async ({ window }) => {
        const doc = window.document;

        doc.querySelector('.nav-item[data-page="goals"]').click();
        await sleep(30);

        doc.getElementById("addGoalBtn").click();
        await sleep(20);

        const modal = doc.getElementById("goalModal");
        assert.equal(modal.hidden, false);

        doc.getElementById("goalNameInput").value = "Read 50 books";
        doc.getElementById("goalTargetInput").value = "50";
        doc.querySelector('#goalForm button[type="submit"]').click();
        await sleep(40);

        assert.equal(modal.hidden, true, "modal closed after save");

        const list = doc.querySelector("[data-goals-list]");
        assert.match(list.textContent, /Read 50 books/u, "goal rendered");

        const saved = JSON.parse(window.localStorage.getItem("ht_goals_v1"));
        assert.equal(saved.length, 1, "goal persisted");
        assert.equal(saved[0].name, "Read 50 books");
        assert.equal(saved[0].target, 50);
    });
});
