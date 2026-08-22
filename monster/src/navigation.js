"use strict";

(() => {
    const runtime = window.HabitFlowModules;
    const validPages = ["dashboard", "calendar", "statistics", "goals", "settings"];
    runtime.setupNavigation = navigate => {
        runtime.$$(".nav-item").forEach(item => item.addEventListener("click", () => navigate(item.dataset.page)));
    };
    runtime.navigate = (page, { renderCurrentPage, closeSidebar }) => {
        runtime.state.currentPage = validPages.includes(page) ? page : "dashboard";
        runtime.renderNavigation();
        runtime.renderPage(renderCurrentPage);
        closeSidebar();
    };
    runtime.renderNavigation = () => {
        runtime.$$(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.page === runtime.state.currentPage));
    };
    runtime.renderPage = renderCurrentPage => {
        runtime.$$(".page-section").forEach(section => section.classList.toggle("active", section.dataset.page === runtime.state.currentPage));
        renderCurrentPage();
    };
})();
