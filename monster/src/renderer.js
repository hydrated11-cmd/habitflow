"use strict";

(() => {
    const runtime = window.HabitFlowModules;
    runtime.$ = (selector, parent = document) => parent.querySelector(selector);
    runtime.$$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
    runtime.createElement = (tag, className = "", attributes = {}) => {
        const element = document.createElement(tag);
        if (className) element.className = className;
        Object.entries(attributes).forEach(([key, value]) => {
            if (value !== null && value !== undefined) element.setAttribute(key, value);
        });
        return element;
    };
    runtime.escapeHTML = value => {
        const div = document.createElement("div");
        div.textContent = value == null ? "" : String(value);
        return div.innerHTML;
    };
})();
