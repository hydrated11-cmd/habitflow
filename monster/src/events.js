"use strict";

window.HabitFlowModules.setupGlobalEvents = function setupGlobalEvents({ handleAction, closeAllModals, closeSidebar }) {
    document.addEventListener("click", event => {
        const target = event.target.closest("[data-action]");
        if (target) handleAction(target);
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") { closeAllModals(); closeSidebar(); }
    });
    window.addEventListener("resize", window.HabitFlowModules.debounce(() => {
        if (window.innerWidth > 900) closeSidebar();
    }, 150));
};
