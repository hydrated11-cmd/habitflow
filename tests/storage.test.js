"use strict";

const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

/*
 * storage.js is a browser script (window + localStorage). We stub both
 * before requiring it, then exercise per-key resilience and save failures.
 */

function makeStorageBackend(initial = {}) {
    const store = new Map(Object.entries(initial));
    return {
        getItem: (key) => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => {
            store.set(key, String(value));
        },
        removeItem: (key) => {
            store.delete(key);
        },
        _store: store,
    };
}

function boot({ localStorageImpl, showToast } = {}) {
    // Fresh module graph each time: logic + state + storage.
    for (const path of [
        require.resolve("../monster/src/logic.js"),
        require.resolve("../monster/src/state.js"),
        require.resolve("../monster/src/storage.js"),
    ]) {
        delete require.cache[path];
    }

    global.window = global;
    global.localStorage = localStorageImpl || makeStorageBackend();
    global.HabitFlowModules = undefined;

    const logic = require("../monster/src/logic.js");
    require("../monster/src/state.js");
    require("../monster/src/storage.js");

    const runtime = global.HabitFlowModules;
    if (showToast) runtime.showToast = showToast;

    return { runtime, logic };
}

const KEYS = {
    habits: "ht_habits_v1",
    history: "ht_history_v1",
    settings: "ht_settings_v1",
    goals: "ht_goals_v1",
};

beforeEach(() => {
    delete global.window;
    delete global.localStorage;
    delete global.HabitFlowModules;
});

test("loadStorage falls back to defaults when nothing is stored", () => {
    const { runtime } = boot();
    runtime.loadStorage();

    assert.ok(Array.isArray(runtime.state.habits));
    assert.ok(runtime.state.habits.length > 0); // DEFAULT_HABITS
    assert.deepEqual(runtime.state.history, {});
    assert.equal(runtime.state.settings.theme, "light");
});

test("a corrupted habits key does not wipe history/settings/goals", () => {
    const backend = makeStorageBackend({
        [KEYS.habits]: "{not json",
        [KEYS.history]: JSON.stringify({ "2026-12-01": { h1: true } }),
        [KEYS.settings]: JSON.stringify({ theme: "dark" }),
        [KEYS.goals]: JSON.stringify([
            { id: "g1", name: "G", target: 3, progress: 1 },
        ]),
    });

    const { runtime } = boot({ localStorageImpl: backend });
    runtime.loadStorage();

    // Corrupted habits → defaults…
    assert.ok(runtime.state.habits.length > 0);
    // …but every other key survived.
    assert.deepEqual(runtime.state.history, { "2026-12-01": { h1: true } });
    assert.equal(runtime.state.settings.theme, "dark");
    assert.equal(runtime.state.goals.length, 1);
    assert.equal(runtime.state.goals[0].name, "G");
});

test("a corrupted settings key still loads habits/history/goals", () => {
    const backend = makeStorageBackend({
        [KEYS.habits]: JSON.stringify([{ id: "h1", name: "Run" }]),
        [KEYS.settings]: "<<<",
        [KEYS.goals]: JSON.stringify([]),
    });

    const { runtime } = boot({ localStorageImpl: backend });
    runtime.loadStorage();

    assert.equal(runtime.state.habits[0].name, "Run");
    assert.equal(runtime.state.settings.theme, "light"); // defaults
    assert.deepEqual(runtime.state.goals, []);
});

test("saveStorage reports failure through showToast instead of throwing", () => {
    const messages = [];
    const throwingBackend = {
        getItem: () => null,
        setItem: () => {
            throw new Error("QuotaExceededError");
        },
        removeItem: () => {},
    };

    const { runtime } = boot({
        localStorageImpl: throwingBackend,
        showToast: (msg) => messages.push(msg),
    });
    runtime.loadStorage();

    const ok = runtime.saveStorage(KEYS.habits, []);
    assert.equal(ok, false);
    assert.equal(messages.length, 1);
    assert.match(messages[0], /Unable to save/);
});

test("saveStorage returns true on success and round-trips JSON", () => {
    const backend = makeStorageBackend();
    const { runtime } = boot({ localStorageImpl: backend });
    runtime.loadStorage();

    const ok = runtime.saveHabits();
    assert.equal(ok, true);

    const raw = backend.getItem(KEYS.habits);
    assert.ok(raw);
    assert.deepEqual(JSON.parse(raw), runtime.state.habits);
});

test("mergeSettings exported by storage matches logic behaviour", () => {
    const { runtime, logic } = boot();
    const defaults = runtime.DEFAULT_SETTINGS;
    const merged = runtime.mergeSettings({ profile: { name: "Zed" } });
    assert.equal(merged.profile.name, "Zed");
    assert.equal(merged.theme, defaults.theme);
    assert.equal(
        merged.dashboardSections.weeklySummary,
        defaults.dashboardSections.weeklySummary,
    );
    assert.equal(
        logic.mergeSettings(defaults, { profile: { name: "Zed" } }).profile
            .name,
        "Zed",
    );
});
