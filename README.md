# HabitFlow

[![CI](https://github.com/hydrated11-cmd/habitflow/actions/workflows/ci.yml/badge.svg)](https://github.com/hydrated11-cmd/habitflow/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-60%20passing-brightgreen)](#testing)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/vanilla-JS-f7df1e.svg)](#architecture)
[![Local-first](https://img.shields.io/badge/data-local--storage%20only-26a269.svg)](#privacy--data)

A customizable, **local-first** productivity and habit-tracking web
application — organize habits, studies, goals and daily activities with a
fast, installable, zero-dependency dashboard.

> **No build step. No server. No accounts.** Plain HTML/CSS/JS that runs
> from any static file host — or straight off your disk.

---

## Quick start

```bash
git clone https://github.com/hydrated11-cmd/habitflow.git
cd habitflow
npm run serve          # → http://localhost:8080
```

Or simply open `monster/index.html` in your browser. That's it.

### Install as an app (PWA)

Open the app in Chrome/Edge/Safari → **Install HabitFlow** (or _Add to Home
Screen_). The service worker caches the app shell, so it launches instantly
and works fully offline.

## Features

### Habits & goals

- **Daily & weekly habits** — pick a cadence (daily or N days/week) and a
  numeric target; the app tracks weekly progress toward it (`3/5 this week`).
- **Streaks with grace** — your current streak doesn't reset at midnight;
  the day isn't over until it's over. Plus all-time best streak.
- **Goals** — track progress against numeric targets with +/- controls.
- **Undo** — every completion toast has an Undo button.

### Insights

- **Dashboard** — stat cards (streak, rate, check-ins), today's list with
  progress bar, monthly habit tracker grid, weekly summary, motivation
  quote, quick actions. Every section can be toggled in Settings.
- **Statistics** — overall completion rate, per-habit performance ranked
  with **target-aware status** (`on track` vs `behind` against each habit's
  weekly target), best/lowest performers, and three Chart.js charts
  (daily, weekly, monthly completion).
- **Calendar** — full month view plus a **GitHub-style contribution
  heatmap** of the last 26 weeks.
- Completion math that's actually honest: denominators start at each
  habit's creation date and never count days that haven't happened yet.

### Look & feel

- Light, dark, AMOLED and **system** themes; five accent colours plus a
  custom colour picker.
- Font size, compact mode, card radius, shadow intensity, dashboard
  density, animation controls.
- Fully responsive with a collapsible sidebar and mobile drawer.

### Data

- **100% local** — everything lives in your browser's `localStorage`.
- **Export / import** JSON backups (validated, versioned, confirmed before
  replacing your data).
- **Multi-tab sync** — edits in one tab propagate to every open tab.

### Power user

| Shortcut | Action                                               |
| -------- | ---------------------------------------------------- |
| `n`      | New habit                                            |
| `g`      | New goal                                             |
| `t`      | Go to Today/Dashboard                                |
| `1`–`5`  | Dashboard · Calendar · Statistics · Goals · Settings |
| `?`      | Keyboard shortcut help                               |
| `Esc`    | Close modal / drawer                                 |

## Privacy & data

HabitFlow has **no backend**. Your data never leaves the device:

- Storage keys: `ht_habits_v1`, `ht_history_v1`, `ht_settings_v1`,
  `ht_goals_v1` in `localStorage`.
- The only network requests are for the web app manifest and your own
  navigation — Chart.js is **vendored** (no CDN).
- Clearing site data deletes everything; export first if you care about it.

See [SECURITY.md](SECURITY.md) to report a vulnerability.

## Architecture

> **Why "monster"?** The folder name is kept from the original project
> layout — the whole application ships inside `monster/`, and everything
> outside it (tests, CI, docs, tooling) supports the repo, not the runtime.
> Serve `monster/` and you're serving HabitFlow.

```
monster/                 ← the application (serve this folder)
├── index.html           Single page; all five views are sections inside it
├── script.js            Orchestration: events, rendering, modals, charts
├── style.css            All styles (CSS custom properties + theme blocks)
├── vendor/              Vendored deps (Chart.js + its MIT license)
└── src/
    ├── logic.js         ★ Pure logic — DOM-free, unit-tested in Node
    ├── state.js         App state + DEFAULT_SETTINGS (single source)
    ├── storage.js       localStorage I/O, per-key error resilience
    ├── renderer.js      DOM helpers ($ , createElement, escapeHTML)
    ├── events.js        Global click / keyboard / resize bindings
    ├── navigation.js    Page switching + nav rendering
    └── utils.js         debounce, etc.

tests/                   node:test suites (logic + storage)
.github/workflows/ci.yml Lint + test on every push/PR
```

**Design rule:** business rules live in `src/logic.js` as pure functions
(arguments in, values out) so they can be tested without a browser.
`script.js` only wires those functions to the DOM.

## Testing

```bash
npm test           # node --test — 60 tests (unit + jsdom integration walkthrough)
npm run lint       # ESLint 9
npm run format     # Prettier, applied repo-wide
```

CI runs format check + lint + tests on Node 22 and 24 (current LTS lines)
for every push and pull request.

## How it compares

HabitFlow occupies a narrow niche on purpose: a **vanilla-JS, local-first,
zero-dependency** habit tracker you can fork, host anywhere, or open from
disk — no build step, no account, no server.

|                   | HabitFlow  | [Habitica](https://github.com/HabitRPG/habitica) | [uhabits](https://github.com/iSoron/uhabits) | [beaverhabits](https://github.com/daya0576/beaverhabits) | [habitsync](https://github.com/jofoerster/habitsync) |
| ----------------- | ---------- | ------------------------------------------------ | -------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| Stack             | vanilla JS | React + API                                      | Kotlin/Java                                  | Python + Docker                                          | web app                                              |
| Data              | 100% local | server accounts                                  | local                                        | local/server                                             | local                                                |
| Accounts          | never      | required                                         | no                                           | optional                                                 | no                                                   |
| Installable (PWA) | ✅ offline | —                                                | native app                                   | —                                                        | ✅                                                   |
| Tests + CI        | ✅         | ✅                                               | ✅                                           | ✅                                                       | —                                                    |
| Runtime deps      | **0**      | many                                             | platform                                     | Python stack                                             | bundled                                              |

Compared with the broader field (Habitica's gamification, uhabits' native
speed, mhabit's WebDAV sync), HabitFlow trades those specialities for
portability: one folder of static files that runs anywhere a browser does.
See [PLAN.md](PLAN.md) §1 for the full research this positioning came from.

## Contributing

Contributions are welcome — read [CONTRIBUTING.md](CONTRIBUTING.md) for the
workflow, conventions and where different kinds of changes belong.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © hydrated11-cmd. Chart.js is vendored under its own MIT
license (`monster/vendor/Chart.js.LICENSE.txt`).
