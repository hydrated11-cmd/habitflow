"use strict";

(() => {
    const runtime = window.HabitFlowModules;
    runtime.$ = (selector, parent = document) => parent.querySelector(selector);
    runtime.$$ = (selector, parent = document) => [
        ...parent.querySelectorAll(selector),
    ];
    runtime.createElement = (tag, className = "", attributes = {}) => {
        const element = document.createElement(tag);
        if (className) element.className = className;
        Object.entries(attributes).forEach(([key, value]) => {
            if (value !== null && value !== undefined)
                element.setAttribute(key, value);
        });
        return element;
    };
    // escapeHTML lives in src/logic.js (pure, testable) — re-export it here
    // so older call sites that read dom.escapeHTML keep working.
    if (runtime.logic) {
        runtime.escapeHTML = runtime.logic.escapeHTML;
    }
})();
