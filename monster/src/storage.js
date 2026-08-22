"use strict";

(() => {
    const runtime = window.HabitFlowModules;
    const { CATEGORIES, DEFAULT_HABITS, DEFAULT_SETTINGS, state, STORAGE_KEYS } = runtime;
    const clone = value => JSON.parse(JSON.stringify(value));
    const normalizeHabits = habits => !Array.isArray(habits) ? clone(DEFAULT_HABITS) : habits.map((habit, index) => ({
        id: habit.id || `habit-${Date.now()}-${index}`, name: habit.name || "Untitled Habit", icon: habit.icon || "⭐",
        category: CATEGORIES.includes(habit.category) ? habit.category : "Other", target: Math.max(1, Number(habit.target) || 1),
        frequency: habit.frequency === "daily" ? "daily" : "weekly", createdAt: habit.createdAt || Date.now()
    }));
    const normalizeHistory = history => {
        if (!history || typeof history !== "object") return {};
        const normalized = {};
        Object.entries(history).forEach(([date, value]) => {
            if (!value || typeof value !== "object") return;
            normalized[date] = {};
            Object.entries(value).forEach(([habitId, completed]) => { normalized[date][habitId] = Boolean(completed); });
        });
        return normalized;
    };
    const normalizeGoals = goals => !Array.isArray(goals) ? [] : goals.map((goal, index) => ({
        id: goal.id || `goal-${Date.now()}-${index}`, name: goal.name || "Untitled Goal", target: Math.max(1, Number(goal.target) || 1),
        progress: Math.max(0, Number(goal.progress) || 0), completed: Boolean(goal.completed), createdAt: goal.createdAt || Date.now()
    }));
    runtime.clone = clone;
    runtime.normalizeHabits = normalizeHabits;
    runtime.normalizeHistory = normalizeHistory;
    runtime.normalizeGoals = normalizeGoals;
    const mergeSettings = settings => ({
        ...DEFAULT_SETTINGS,
        ...settings,
        profile: { ...DEFAULT_SETTINGS.profile, ...(settings?.profile || {}) },
        dashboardSections: { ...DEFAULT_SETTINGS.dashboardSections, ...(settings?.dashboardSections || {}) }
    });
    runtime.loadStorage = () => {
        try {
            const habits = localStorage.getItem(STORAGE_KEYS.habits), history = localStorage.getItem(STORAGE_KEYS.history);
            const settings = localStorage.getItem(STORAGE_KEYS.settings), goals = localStorage.getItem(STORAGE_KEYS.goals);
            state.habits = habits ? normalizeHabits(JSON.parse(habits)) : clone(DEFAULT_HABITS);
            state.history = history ? normalizeHistory(JSON.parse(history)) : {};
            state.settings = settings ? mergeSettings(JSON.parse(settings)) : mergeSettings();
            state.goals = goals ? normalizeGoals(JSON.parse(goals)) : [];
        } catch (error) {
            console.error("HabitFlow storage error:", error);
            state.habits = clone(DEFAULT_HABITS); state.history = {}; state.settings = mergeSettings(); state.goals = [];
        }
    };
    const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
    runtime.saveHabits = () => save(STORAGE_KEYS.habits, state.habits);
    runtime.saveHistory = () => save(STORAGE_KEYS.history, state.history);
    runtime.saveSettings = () => save(STORAGE_KEYS.settings, state.settings);
    runtime.saveGoals = () => save(STORAGE_KEYS.goals, state.goals);
})();
