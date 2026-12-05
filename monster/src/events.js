"use strict";

window.HabitFlowModules.setupGlobalEvents = function setupGlobalEvents({
    handleAction,
    closeAllModals,
    closeSidebar,
}) {
    document.addEventListener("click", (event) => {
        const target = event.target.closest("[data-action]");
        if (target) handleAction(target);
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeAllModals();
            closeSidebar();
        }
        if (event.key === "Tab") {
            const openModal = [
                ...document.querySelectorAll(".modal-backdrop"),
            ].find((m) => !m.hidden);
            if (!openModal) return;
            const focusables = [
                ...openModal.querySelectorAll(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
                ),
            ].filter((el) => !el.disabled && el.offsetParent !== null);
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });
    window.addEventListener(
        "resize",
        window.HabitFlowModules.debounce(() => {
            if (window.innerWidth > 900) closeSidebar();
        }, 150),
    );
};
