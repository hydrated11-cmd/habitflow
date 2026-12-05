"use strict";

(() => {
    const runtime = window.HabitFlowModules;
    const {
        CATEGORIES,
        DEFAULT_HABITS,
        DEFAULT_SETTINGS,
        state,
        STORAGE_KEYS,
        logic,
    } = runtime;

    const clone = logic.clone;
    const normalizeHabits = (habits) =>
        logic.normalizeHabits(habits, DEFAULT_HABITS, CATEGORIES);
    const normalizeHistory = (history) => logic.normalizeHistory(history);
    const normalizeGoals = (goals) => logic.normalizeGoals(goals);
    const mergeSettings = (settings) =>
        logic.mergeSettings(DEFAULT_SETTINGS, settings);

    runtime.clone = clone;
    runtime.normalizeHabits = normalizeHabits;
    runtime.normalizeHistory = normalizeHistory;
    runtime.normalizeGoals = normalizeGoals;
    runtime.mergeSettings = mergeSettings;

    // Load each storage key independently so one corrupted value cannot
    // silently reset every other key to defaults.
    const safeParse = (key, fallback) => {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            return JSON.parse(raw);
        } catch (error) {
            console.error(`HabitFlow: failed to read "${key}":`, error);
            return fallback;
        }
    };

    runtime.loadStorage = () => {
        const habits = safeParse(STORAGE_KEYS.habits, null);
        const history = safeParse(STORAGE_KEYS.history, null);
        const settings = safeParse(STORAGE_KEYS.settings, null);
        const goals = safeParse(STORAGE_KEYS.goals, null);

        state.habits = habits ? normalizeHabits(habits) : clone(DEFAULT_HABITS);
        state.history = history ? normalizeHistory(history) : {};
        state.settings = settings ? mergeSettings(settings) : mergeSettings();
        state.goals = goals ? normalizeGoals(goals) : [];
    };

    // A failed save (private mode / quota) must surface instead of vanishing.
    runtime.saveStorage = (key, value) => {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`HabitFlow: failed to write "${key}":`, error);
            if (runtime.showToast) {
                runtime.showToast(
                    "Unable to save changes — storage may be full or blocked.",
                );
            }
            return false;
        }
    };
    runtime.saveHabits = () =>
        runtime.saveStorage(STORAGE_KEYS.habits, state.habits);
    runtime.saveHistory = () =>
        runtime.saveStorage(STORAGE_KEYS.history, state.history);
    runtime.saveSettings = () =>
        runtime.saveStorage(STORAGE_KEYS.settings, state.settings);
    runtime.saveGoals = () =>
        runtime.saveStorage(STORAGE_KEYS.goals, state.goals);
})();
