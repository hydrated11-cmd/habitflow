// ESLint flat config for HabitFlow (browser scripts + Node tests).
const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
    {
        ignores: ["node_modules/**", "monster/vendor/**", "monster/index.html"],
    },
    js.configs.recommended,
    {
        files: ["monster/**/*.js"],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "script",
            globals: {
                ...globals.browser,
                // Provided by the vendored Chart.js UMD bundle.
                Chart: "readonly",
            },
        },
        rules: {
            // The legacy code base still has some unused vars in dead paths;
            // keep them visible but non-blocking while the refactor lands.
            "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
            "no-console": "off",
            "no-empty": ["error", { allowEmptyCatch: true }],
        },
    },
    {
        files: ["monster/src/logic.js"],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "script",
            globals: {
                ...globals.browser,
                module: "readonly",
                exports: "readonly",
                require: "readonly",
            },
        },
        rules: {
            "no-unused-vars": "off",
        },
    },
    {
        files: ["tests/**/*.js", "scripts/**/*.js", "eslint.config.js"],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "commonjs",
            globals: {
                ...globals.node,
            },
        },
        rules: {
            "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
        },
    },
];
