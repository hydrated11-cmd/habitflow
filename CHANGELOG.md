# Changelog

All notable changes to HabitFlow are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.1.0] - 2026-12-05

### Added

- **Test suite** — 60 tests (`npm test`, Node's built-in runner): unit tests
  for streaks, completion statistics, normalization, backup validation and
  storage resilience, plus a jsdom **integration walkthrough** that boots the
  real app and exercises complete/undo, shortcuts, heatmap, theme switch,
  charts, weekly badges, future-date guard, export and import end to end,
  plus edit/delete confirm flow, dashboard section toggles, multi-tab sync,
  settings-page hygiene, all destructive paths (clear history, reset
  tracker, scoped appearance reset), and full habit/goal CRUD through the
  modal forms.
- **CI** — GitHub Actions workflow running format check + lint + tests on
  Node 22 and 24 (current LTS lines; Node 20 is EOL and unsupported by
  the test toolchain).
- **Linting** — ESLint 9 flat config (`npm run lint`).
- **Formatting** — Prettier (`npm run format` / `format:check`), enforced in CI.
- **Repo hygiene** — MIT `LICENSE`, `.gitignore`, `.gitattributes` (LF),
  `.editorconfig`, `CONTRIBUTING.md`, `SECURITY.md`.
- **Weekly targets** — habit rows show `3/5 this week` progress against
  `habit.target`; statistics are target-aware.
- **Contribution heatmap** — GitHub-style 26-week heatmap on the Calendar page.
- **PWA** — web app manifest, SVG icon and offline-first service worker
  (stale-while-revalidate, so assets refresh in the background without
  breaking offline use); HabitFlow is now installable and works fully
  offline.
- **Keyboard shortcuts** — `n` new habit, `g` new goal, `t` today, `1`–`5`
  pages, `?` shortcut help overlay.
- **Undo toast** — completing a habit shows a 5-second toast with an Undo
  action.
- **Promise-based confirm dialog** — `#confirmModal` wired up; replaces all
  `window.confirm` calls with an accessible dialog (focus trap, Escape).
- **Multi-tab sync** — changes made in one tab reload automatically in others.
- **"System" theme** — selectable in both theme pickers (segmented control
    - settings dropdown), follows the OS colour scheme with live updates.

### Fixed

- **Habits could not be edited or deleted from the UI** — `case "edit-habit"`
  existed but no button ever emitted it, so the habit modal's delete button
  was unreachable. Habit rows (dashboard tracker + Today list) now have an
  edit affordance (✎) that opens the modal in edit mode.
- **Contribution heatmap misaligned** — the 26-week grid started mid-week and
  stopped at last Monday, so columns didn't line up with weekdays and the
  current week (including today) was missing. The grid now covers exactly 26
  full weeks ending with the current one.
- **Import was completely broken** — the file input's `change` listener was
  never attached, so Settings → Import did nothing.
- **Theme system inert** — CSS keyed off `body.theme-*` while JS set
  `html[data-theme]`; font-size, compact-mode, reduced-motion and
  animations-disabled selectors never matched. All now wired.
- **Dashboard section toggles** — `updateSetting` rejected `dashboard.*`
  keys; sections now hide/show for real.
- **Double percent** — completion rate rendered `47%%`.
- **Profile never rendered** — greeting/sidebar now show the saved profile;
  default name de-hardcoded.
- **XSS** — `escapeHTML` now escapes quotes as well as `<>&`, making it safe
  in attribute sinks (`data-id`, `value=`).
- **Storage fragility** — each key loads independently (one corrupted value
  no longer wipes the rest); failed saves surface as a toast instead of
  vanishing silently.
- **Unsafe import** — now asks for confirmation, validates shape/version and
  deep-merges settings (`profile`, `dashboardSections` preserved).
- **Stats math** — denominators start at each habit's `createdAt`; future
  dates excluded everywhere; weekly summary no longer counts days that
  haven't happened; best-day selection no longer seeded with `-1`.
- **Future dates** — check-ins can no longer be toggled on future days.
- **`confirmBeforeDeleting` respected** — delete habit/goal, clear history
  and reset all honour the setting.
- **`resetAppearance` scope** — resets appearance keys only (previously wiped
  profile, behaviour and dashboard preferences).
- **"Last 30 days" chart** — now renders 30 points instead of 7.
- **"Completed habits" card** — relabelled "Total check-ins" to match what
  it counts.
- **Chart.js CDN** — vendored locally (MIT) with a license file; no more
  third-party script dependency without SRI.
- **`chartOptions`** — removed dead `fill` parameter and invalid
  `grid.drawBorder` (Chart.js v4 uses `border.display`).
- **Dead selector lookups** — removed `[data-week-completed]` and
  `[data-today-count]` queries; no element ever carried those attributes
  (the id-based `#weeklyCompleted` / `#todayCompletedCount` elements already
  drive those displays).
- **Dead UI** — `#goalsEmptyState`, `#toastContainer`, `#confirmModal` and
  the icon datalist are now actually used; removed the never-firing
  `.modal-overlay` listener and the `#habit-frequency` lookup.
- **Missing settings** — `current-month` option added to Today-button
  behaviour; `data-app-version` attribute added so the version renders.
- **A11y** — `aria-current` on the active nav item, `aria-expanded` on the
  mobile menu, focus trap in modals, toasts inside the `aria-live` container.

### Changed

- **Single source of truth** — duplicated `DEFAULT_SETTINGS` removed from
  `script.js`; pure logic extracted to `monster/src/logic.js` (DOM-free,
  testable in Node).
- Line endings normalized to LF; `README.md` rewritten with quick start,
  architecture and feature documentation.

## [2.0.0] - 2026-08-17

### Added

- Initial v2 dashboard: habits, calendar, statistics with Chart.js, goals,
  settings, export/import, themes (light/dark/AMOLED), local-first storage.
