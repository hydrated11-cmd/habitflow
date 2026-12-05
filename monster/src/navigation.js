"use strict";

(() => {
    const runtime = window.HabitFlowModules;
    const validPages = [
        "dashboard",
        "calendar",
        "statistics",
        "goals",
        "settings",
    ];
    runtime.setupNavigation = (navigate) => {
        runtime
            .$$(".nav-item")
            .forEach((item) =>
                item.addEventListener("click", () =>
                    navigate(item.dataset.page),
                ),
            );
    };
    runtime.navigate = (page, { renderCurrentPage, closeSidebar }) => {
        runtime.state.currentPage = validPages.includes(page)
            ? page
            : "dashboard";
        runtime.renderNavigation();
        runtime.renderPage(renderCurrentPage);
        closeSidebar();
    };
    runtime.renderNavigation = () => {
        runtime.$$(".nav-item").forEach((item) => {
            const active = item.dataset.page === runtime.state.currentPage;
            item.classList.toggle("active", active);
            if (active) {
                item.setAttribute("aria-current", "page");
            } else {
                item.removeAttribute("aria-current");
            }
        });
    };
    runtime.renderPage = (renderCurrentPage) => {
        runtime
            .$$(".page-section")
            .forEach((section) =>
                section.classList.toggle(
                    "active",
                    section.dataset.page === runtime.state.currentPage,
                ),
            );
        renderCurrentPage();
    };
})();
