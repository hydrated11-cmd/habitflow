"use strict";

(() => {
    const runtime = window.HabitFlowModules ||= {};

    runtime.APP_VERSION = "2.0.0";
    runtime.STORAGE_KEYS = {
        habits: "ht_habits_v1",
        history: "ht_history_v1",
        settings: "ht_settings_v1",
        goals: "ht_goals_v1"
    };
    runtime.DEFAULT_HABITS = [
        { id: "football-training", name: "Football Training", icon: "⚽", category: "Fitness", target: 5, frequency: "weekly", createdAt: Date.now() },
        { id: "college-study", name: "College Study", icon: "📚", category: "Study", target: 5, frequency: "weekly", createdAt: Date.now() },
        { id: "backlog-study", name: "Backlog Study", icon: "📝", category: "Study", target: 3, frequency: "weekly", createdAt: Date.now() },
        { id: "workout", name: "Workout", icon: "🏋️", category: "Fitness", target: 4, frequency: "weekly", createdAt: Date.now() },
        { id: "drink-water", name: "Drink Water", icon: "💧", category: "Health", target: 7, frequency: "daily", createdAt: Date.now() },
        { id: "sleep-on-time", name: "Sleep on Time", icon: "😴", category: "Health", target: 7, frequency: "daily", createdAt: Date.now() },
        { id: "reading", name: "Reading", icon: "📖", category: "Personal", target: 4, frequency: "weekly", createdAt: Date.now() },
        { id: "meditation", name: "Meditation", icon: "🧘", category: "Personal", target: 7, frequency: "daily", createdAt: Date.now() }
    ];
    runtime.DEFAULT_SETTINGS = {
        theme: "light", accent: "#6366f1", fontSize: "medium", compactMode: false,
        animations: true, weekStart: "monday", reducedMotion: false, todayBehavior: "current-month",
        profile: { name: "Tirthraj", username: "", bio: "Personal workspace", avatar: "T", color: "#4f6df5" },
        customAccent: "#6366f1", cardRadius: "medium", shadowIntensity: "medium", dashboardDensity: "comfortable",
        calendarShowTicks: true, calendarShowCounts: true, calendarShowStreaks: false,
        autoSave: true, confirmBeforeDeleting: true, rememberLastPage: false, openDashboardOnStartup: true,
        sidebarCollapsedByDefault: false, dailyReminder: false, reminderTime: "09:00", streakReminder: false,
        goalReminder: false, weeklySummary: false,
        dashboardSections: { currentStreak: true, bestStreak: true, completionRate: true, activeHabits: true, daysTracked: true, dailyProgress: true, habitTracker: true, dailyReminder: true, weeklySummary: true, quickActions: true }
    };
    runtime.CATEGORIES = ["Fitness", "Study", "Health", "Personal", "Work", "Other"];
    runtime.state = {
        habits: [], history: {}, settings: {}, goals: [], currentDate: new Date(),
        currentPage: "dashboard", editingHabitId: null, editingGoalId: null, charts: {}
    };
})();
