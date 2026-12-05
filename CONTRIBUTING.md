# Contributing to HabitFlow

Thanks for your interest in contributing! This document explains how to get
set up and what we look for in contributions.

## Getting started

```bash
git clone https://github.com/hydrated11-cmd/habitflow.git
cd habitflow
npm ci          # installs dev dependencies (ESLint)
```

HabitFlow has **no build step and no runtime dependencies** — the app is
plain HTML/CSS/JS under `monster/`. To run it locally:

```bash
npm run serve   # python3 -m http.server 8080 --directory monster
# then open http://localhost:8080
```

Opening `monster/index.html` directly from disk also works.

## Development workflow

1. Fork and create a feature branch from `main`.
2. Make your change.
3. Run the checks:

    ```bash
    npm run lint   # ESLint
    npm test       # node --test tests/
    ```

4. Update `CHANGELOG.md` under an `### Added` / `### Fixed` / `### Changed`
   heading describing your change.
5. Open a pull request with a clear description of the problem and solution.

## Project layout

```
monster/               The application (serve this folder)
  index.html           Single page; all views live here
  script.js            UI/orchestration layer (DOM, events, rendering)
  style.css            All styles
  vendor/              Vendored third-party code (Chart.js + license)
  src/
    logic.js           PURE logic — no DOM, no state; unit-tested in Node
    state.js           App state + default settings/habits (single source)
    storage.js         localStorage load/save, per-key resilience
    renderer.js        Small DOM helpers ($, createElement, escapeHTML)
    events.js          Global click/keyboard/resize bindings
    navigation.js      Page switching + nav rendering
    utils.js           debounce etc.
tests/                 node:test suites for logic + storage
```

### Where does my change go?

- **Business rules** (streaks, rates, targets, validation) →
  `monster/src/logic.js`, with a test in `tests/logic.test.js`.
  Logic there must stay pure: take arguments, return values, touch nothing
  global.
- **Defaults / schema** → `monster/src/state.js` (the _only_ copy of
  `DEFAULT_SETTINGS`).
- **Rendering / events** → `monster/script.js` or `monster/src/*.js`.
- **Styles** → `monster/style.css` (CSS custom properties live in `:root`;
  themes set them on `html[data-theme]`).

## Coding conventions

- **ES2022, vanilla JS** — no frameworks, no bundler, no runtime deps.
- **LF line endings** (enforced via `.gitattributes` + `.editorconfig`).
- **Escape user data** — any interpolation of user-controlled strings into
  HTML must go through `escapeHTML()` (quotes included).
- **Confirm destructive actions** — use `showConfirm({...})` (promise-based),
  and respect `settings.confirmBeforeDeleting`.
- **Accessibility** — interactive elements need labels; keep `aria-current`,
  `aria-expanded` and focus management up to date when adding UI.
- **i18n note** — UI strings are currently English-only; keep strings
  human-readable and out of `logic.js` where possible.

## Reporting bugs

- **Security issues** → see [SECURITY.md](SECURITY.md); do not open a
  public issue.
- **Bugs** → open an issue with: what you did, what you expected, what
  happened, browser + OS.
- **Feature ideas** → open an issue first so we can discuss scope before
  you invest time.

## License

By contributing, you agree that your contributions will be licensed under
the [MIT License](LICENSE) covering this project.
