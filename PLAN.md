# HabitFlow Improvement Plan

**Date:** 2026-12-05 · **Branch:** `arena/a281c569-habitflow` · **Status:** executing

Goal: fix the review findings, then lift HabitFlow to (and beyond) the standard of the
best comparable open-source habit trackers on GitHub.

---

## 1. Comparison with the best similar GitHub repos

Repositories examined via GitHub search/API (stars, license, tooling, features):

| Repo                                                                      | Stars | License | Tests                         | CI            | Notable strengths we lack                                                         |
| ------------------------------------------------------------------------- | ----- | ------- | ----------------------------- | ------------- | --------------------------------------------------------------------------------- |
| [HabitRPG/habitica](https://github.com/HabitRPG/habitica)                 | 14.3k | GPL-3   | Mocha suite                   | ✅ `test.yml` | ESLint config, contributing docs, mature structure                                |
| [iSoron/uhabits](https://github.com/iSoron/uhabits)                       | 10.5k | GPL-3   | ✅                            | ✅            | Flexible schedules, streak grace semantics                                        |
| [daya0576/beaverhabits](https://github.com/daya0576/beaverhabits)         | 1.9k  | BSD-3   | ✅ pytest (`tests/` 17 files) | ✅ + badges   | API layer, Docker, derivatives docs                                               |
| [FriesI23/mhabit](https://github.com/FriesI23/mhabit)                     | 1.7k  | —       | ✅                            | ✅            | Local-first sync (WebDAV), i18n                                                   |
| [jofoerster/habitsync](https://github.com/jofoerster/habitsync)           | 350   | BSD-3   | —                             | —             | **PWA**, `SECURITY.md`, `CHANGELOG.md`, FAQ, Docker                               |
| [Jinjinov/OpenHabitTracker](https://github.com/Jinjinov/OpenHabitTracker) | 314   | GPL-3   | —                             | —             | `.gitattributes`, `CONTRIBUTING`, `CODE_OF_CONDUCT`, backup                       |
| [Vsein/Neohabit](https://github.com/Vsein/Neohabit)                       | 295   | AGPL-3  | —                             | —             | Heatmaps, **"X times in Y days" targets**, `.prettierrc`, `docs/`, `UPGRADING.md` |
| [zackha/habit](https://github.com/zackha/habit)                           | 253   | MIT     | —                             | —             | Calendar heatmap, dark mode polish, Nuxt SSR                                      |
| [edrisranjbar/lifeos](https://github.com/edrisranjbar/lifeos)             | 131   | MIT     | —                             | —             | `CONTRIBUTING`, translated READMEs, `docs/`, MCP integration                      |

### What every serious comparable repo has (and HabitFlow doesn't)

1. **LICENSE** — HabitFlow has none (GitHub shows _license: null_).
2. **Tests** — beaverhabits ships a full pytest suite; HabitFlow has zero.
3. **CI** — Habitica/beaverhabits run tests on every push; HabitFlow has no workflows.
4. **`.gitignore` / `.editorconfig` / `.gitattributes`** — none; files even carried CRLF endings.
5. **README** — badges, feature list, quick start, screenshots. HabitFlow's README is 2 lines.
6. **Repo hygiene** — topics, `CONTRIBUTING`, `SECURITY.md`, `CHANGELOG`.

### Ideas worth adopting (so HabitFlow ends up _better_)

| Source                             | Idea                                               | How we adopt it                                                                      |
| ---------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Neohabit                           | Targets mean something ("X times in Y days")       | **Use `habit.target`**: weekly progress "3/5 this week", target-aware stats          |
| Loop / uhabits                     | Streak doesn't die at midnight before you check in | **Streak grace**: current streak counts through yesterday until the day fully passes |
| habitsync, zackha/habit            | PWA / installable offline app                      | **`manifest.webmanifest` + service worker** (perfect fit: static + localStorage)     |
| Neohabit, zackha, OpenHabitTracker | Calendar heatmap                                   | **GitHub-style contribution heatmap** on the Calendar page                           |
| OpenHabitTracker, Habitica         | Keyboard shortcuts                                 | **Shortcuts** (`n` new habit, `t` today, `1-5` pages, `?` help)                      |
| Habitica, beaverhabits             | Tests + CI as a gate                               | **`node --test` suite + GitHub Actions workflow**                                    |
| Neohabit, zackha                   | Formatters                                         | **ESLint flat config + Prettier + `.editorconfig`**                                  |
| beaverhabits, habitsync            | Badges & docs                                      | **README overhaul** (badges, features, quick start, architecture, privacy)           |
| habitsync                          | `SECURITY.md` + `CHANGELOG.md`                     | Add both                                                                             |
| zackha/habit, Habitica             | Custom confirm UX                                  | Wire the **dead `#confirmModal`** instead of `window.confirm`                        |
| —                                  | Undo                                               | **Undo toast** after completing a habit                                              |

**Conclusion:** no popular vanilla-JS, local-first habit tracker exists — HabitFlow can own
that niche. Plan: fix correctness first, add the test/CI/docs baseline every serious repo
has, then ship the differentiating features above.

---

## 2. Findings → plan mapping (19 findings, priority order)

| #   | Finding                                                                                                                                                                                                                           | File(s)                                             | Phase                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------ |
| 1   | **Import broken** — `#importFileInput` change listener never attached                                                                                                                                                             | `script.js:3267`, `index.html:1311`                 | P1                       |
| 2   | **Theme system inert** — CSS keys off `body.theme-*`, JS sets `html[data-theme]`; `data-font-size`, `animations-disabled` have no CSS; accent/segmented `.active` never toggled; "system" theme unimplemented                     | `style.css`, `script.js:2890–2970`                  | P1                       |
| 3   | **Dashboard section toggles dead** — `updateSetting` guard rejects `dashboard.*` keys; no show/hide rendering                                                                                                                     | `script.js:3090`, `index.html` panels               | P1                       |
| 4   | **Double percent display** + **profile never rendered** (hardcoded "Tirthraj", `saveProfile` no-op)                                                                                                                               | `script.js:122, 791, 3075`, `index.html:142,227`    | P1                       |
| 5   | **XSS** — `escapeHTML` doesn't escape quotes, used in attribute sinks (`data-id`, `value=`)                                                                                                                                       | `src/renderer.js:15`                                | P1                       |
| 6   | **Storage fragility** — one `try/catch` for all keys; `save()` swallows errors; no multi-tab sync                                                                                                                                 | `src/storage.js:14,49`                              | P1                       |
| 7   | **Import unsafe** — no confirm, no version/shape validation, shallow settings merge                                                                                                                                               | `script.js:3298`                                    | P1                       |
| 8   | **Future dates toggleable**; **stats count pre-`createdAt` dates**; weekly summary counts future days; best-streak `reduce` init `-1`; "Last 30 days" renders 7                                                                   | `script.js:1376, 882, 1585, 1635`, `index.html:756` | P1                       |
| 9   | **`habit.target`/`frequency` stored but never read**                                                                                                                                                                              | `script.js:1867`                                    | P1 (display) / P4 (full) |
| 10  | **`confirmBeforeDeleting` ignored**; `resetAppearance` wipes _all_ settings                                                                                                                                                       | `script.js:131, 3146`                               | P1                       |
| 11  | **Dead/broken UI**: `#habit-frequency` missing (crash path in `handleGoalSubmit` via `#goal-frequency`), `#confirmModal`/`#toastContainer`/`#goalsEmptyState` unused, `.modal-overlay` listener dead, icon picker never populated | `index.html:1229–1303`, `script.js:1703, 2170`      | P1                       |
| 12  | **Chart.js CDN without SRI**; `chartOptions` has dead `fill` param + invalid `grid.drawBorder` (v4)                                                                                                                               | `index.html:23–26`, `script.js:2746`                | P1                       |
| 13  | **`#todayBehaviorSetting` missing "current-month" option**                                                                                                                                                                        | `index.html:1181`                                   | P1                       |
| 14  | **`data-app-version` attribute absent** → version render no-op                                                                                                                                                                    | `index.html:142`                                    | P1                       |
| 15  | **A11y**: no `aria-current` on nav, no `aria-expanded` on mobile menu, toasts outside `aria-live`, no focus trap in modals                                                                                                        | `navigation.js`, `script.js`                        | P1                       |
| 16  | **Stats metric mislabeled** — "Completed habits" = total check-ins                                                                                                                                                                | `script.js:911`                                     | P1                       |
| 17  | **No tests / no CI / no LICENSE / no `.gitignore` / 2-line README**                                                                                                                                                               | repo root                                           | P2–P3                    |
| 18  | **`DEFAULT_SETTINGS` duplicated** in `script.js` and `src/state.js` — must stay in sync by hand                                                                                                                                   | both                                                | P2                       |
| 19  | **Dead code** in `chartOptions`/`setupModalEvents`; `monster/` name unexplained in docs                                                                                                                                           | `script.js`                                         | P3 (docs)                |

Verified-not-bugs (deferred load order, legacy selector map, monday/sunday week start,
`[hidden]` rule, sidebar collapse, `color-mix` accent) — no change needed.

---

## 3. Phases

### P0 — Plan ✅

- [x] Research comparable GitHub repos (`gh search` / `gh api`).
- [x] Write this plan.

### P1 — Correctness (all 19 findings)

Files: `monster/script.js`, `monster/index.html`, `monster/style.css`, `monster/src/*.js`.

1. **Import**: bind `change` directly on `#importFileInput` (no legacy-map indirection);
   add confirm dialog, payload validation (shape + version, via `normalize*`), deep settings
   merge (`mergeSettings`).
2. **Theme**: switch CSS selectors to `html[data-theme="…"]`; add CSS for
   `[data-font-size]` (zoom-based scale) and `body.animations-disabled`; implement
   `system` theme via `matchMedia`; toggle `.active` on accent swatches + segmented
   buttons in `renderThemeState`; sync the three theme pickers.
3. **Dashboard sections**: allow `dashboard.*` keys in `updateSetting` (write to
   `settings.dashboardSections`), add `data-section` attributes to the six panels and
   hide/show in `renderDashboard`; wire the density setting if present.
4. **Profile**: render saved name into greeting + sidebar; scope `resetAppearance` to
   appearance keys only; fix double-percent (locate `%%` output).
5. **XSS**: `escapeHTML` escapes `&<>"'`; sanitize imported ids.
6. **Storage**: per-key `try/catch` on load, `save()` reports failure via toast,
   `storage` event listener → reload + re-render (multi-tab).
7. **Stats math**: denominators start at `max(start, habit.createdAt)`; exclude future
   dates everywhere; weekly summary stops at today; best-streak reduce starts at `0`;
   daily chart → 30 days to match its label; rename/repurpose "Completed habits" card.
8. **Guards**: `toggleHabitCompletion` rejects future dates; `confirmBeforeDeleting`
   honored in delete/clear paths; `data-app-version` attribute added.
9. **Dead UI**: remove `.modal-overlay` listener + `#goal-frequency` crash path (unhide
   `#goal-target`); use HTML `#goalsEmptyState`; move toasts into `#toastContainer`;
   populate icon `<datalist>` from `ICONS`; add missing `current-month` behavior option.
10. **Confirm modal**: promise-based `showConfirm()` on `#confirmModal`, replacing all
    five `window.confirm` calls.
11. **A11y**: `aria-current` on nav, `aria-expanded` on mobile menu, focus trap +
    focus restore in modals, `aria-live` toasts.
12. **Charts**: vendor `chart.umd.js` locally (MIT, from npm 4.4.7) under
    `monster/vendor/` + license note; drop CDN; fix `chartOptions` dead/invalid options;
    single chart update on statistics open.

**Acceptance:** all fixes in place; app still loads as pure static files.

### P2 — Tests & single source of truth

1. Extract pure logic into **`monster/src/logic.js`** (UMD-style: browser global + CommonJS):
   date utils, streak calc (with grace), completion stats, weekly summary, habit
   performance, `normalize*`, `mergeSettings`, import validation, escapeHTML,
   weekly-target helpers. `script.js` delegates (state-dependent wrappers keep signatures).
2. Delete the duplicate `DEFAULT_SETTINGS` from `script.js`; validate against
   `state.js`'s export.
3. **`package.json`** with `npm test` (`node --test tests/`) and `npm run lint`.
4. **`tests/`**:
    - `logic.test.js` — streaks (incl. grace + gaps), stats boundaries (`createdAt`,
      future dates), weekly summary, normalize/merge, escapeHTML, import validation,
      weekly targets.
    - `storage.test.js` — per-key resilience + save failure, with a stubbed `localStorage`.

**Acceptance:** `npm test` green; behavior covered at the exact spots that were buggy.

### P3 — Repo hygiene & DX (baseline every top repo has)

- `LICENSE` (MIT — trivially changeable), `.gitignore`, `.gitattributes` (LF),
  `.editorconfig`, `eslint.config.js`, Prettier config.
- `.github/workflows/ci.yml` — install, lint, test on push/PR.
- `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`.
- **README rewrite**: badges (CI/test/license), what-it-is, feature list (incl. new
  features), quick start (open `monster/index.html` or any static server), architecture
  diagram of `src/` modules, data/privacy model (100% local), keyboard shortcuts,
  comparison note, contributing links. Explain the `monster/` folder name.

**Acceptance:** GitHub would show license, topics-ready README, green CI.

### P4 — Differentiating features (better than the comparison set)

1. **Weekly targets**: habit rows + Today list show `3/5 this week`; statistics habit
   performance becomes target-aware ("on track" vs "behind").
2. **Streak grace** (if not already folded into P1): current streak survives until the
   local day fully ends.
3. **Contribution heatmap** (GitHub-style, last 26 weeks) on the Calendar page.
4. **PWA**: `manifest.webmanifest` + SVG icon + service worker (cache-first app shell)
    - registration — installable, works offline.
5. **Keyboard shortcuts** + `?` help overlay.
6. **Undo toast** on habit completion toggle (5 s window).

**Acceptance:** each feature works offline against localStorage; no regressions in tests.

### P5 — Verification

- `npm test`, `npm run lint` green.
- Static-server smoke test (`python3 -m http.server`): all pages render, no 404s for
  vendored/PWA assets.
- Final review pass over the diff; update this checklist.

---

## 3.5 Execution status (2026-12-05)

- **P0 ✅** plan written; GitHub comparison done.
- **P1 ✅** all 19 findings fixed (see §2); 40-item checklist PASS.
- **P2 ✅** `monster/src/logic.js` (pure UMD), script/storage/renderer delegate;
  `tests/logic.test.js` + `tests/storage.test.js` + `tests/app.test.js`
  (jsdom integration walkthrough); **60/60 tests**.
- **P3 ✅** LICENSE, .gitignore, .gitattributes, .editorconfig, eslint.config.js
  (ESLint 9 flat), `.github/workflows/ci.yml` (Node 22+24 — revised from
  the plan's 20+22: Node 20 hit EOL in April 2026 and jsdom's undici@8
  requires Node ≥ 22.15 zstd APIs), SECURITY.md,
  CONTRIBUTING.md, CHANGELOG.md, README rewrite — including the plan-required
  **comparison note** (How it compares) and the **`monster/` folder-name
  explanation**. **Prettier adopted** (`.prettierrc` + `.prettierignore` +
  `format`/`format:check` scripts, enforced as a CI step; repo-wide
  `prettier --write` applied — tests/lint stayed green afterwards).
- **P4 ✅** weekly target badges (`3/5` on Today list + habit tracker rows)
  and **target-aware Statistics** (`on track` / `behind` chips per habit),
  all via `logic.getWeeklyTargetProgress`; 26-week contribution
  heatmap on Calendar page, PWA (`manifest.webmanifest` + `icon.svg` + cache-first
  `sw.js` + registration), keyboard shortcuts (`n`/`g`/`t`/`1`–`5`/`?` help overlay).
  Undo toast (now a true **5 s** window per the plan) + streak grace were
  completed in P1. Also closed in this pass: **system theme UI option**
  (logic existed but neither picker offered it — now both do, AMOLED added
  to the dropdown for parity).
- **P5 ✅** `npm test` 60/60, `npm run lint` clean, `node --check` on all JS,
  HTML tag balance 0 mismatches, static smoke: 15/15 assets HTTP 200 (plus
  every local ref in served index.html), SW shell files all present, manifest
  parses, LF-only files.
  **Final diff review pass:** ID/selector cross-reference audit — all 44
  `$()` lookups resolve (16 via `LEGACY_SELECTOR_MAP`, 6 created dynamically,
  rest direct); function-definition audit — no undefined local calls; module
  load smoke in a browser-equivalent VM (window === globalThis) — 8/8 modules
  load in dependency order, 28 runtime keys, 25 logic fns wired. Zero defects
  found in the review pass.
  **Browser walkthrough — automated (jsdom):** `tests/app.test.js` boots the
  real index.html + all scripts headless and exercises the full user journey:
  boot/profile render, complete+undo, shortcuts, heatmap, theme switch,
  3 charts (daily=30 points), weekly badges, future-date guard, export blob,
  import confirm flow. **It caught and fixed a real bug**: the contribution
  heatmap grid was weekday-misaligned and omitted the current week (incl.
  today) — `start = weekStart − 181d` → `weekStart − 175d`.
  Final: **60/60 tests, lint clean.** (Real-browser/PWA behaviour remains
  for a human — jsdom has no service worker or canvas.)
  **Second audit pass found a critical bug:** habits were uneditable /
  undeletable — `case "edit-habit"` existed but no button emitted it, so
  `#deleteHabitBtn` was unreachable. Fixed with ✎ edit buttons on tracker +
  Today rows; regression test added. Also added coverage for dashboard
  section toggles, multi-tab `storage` sync, and settings hygiene
  (version render, icon datalist, `aria-expanded`).
  **Third audit pass:** data-attribute triangle (addData → HTML → renderer)
  fully consistent after removing two orphaned guarded lookups; action-map
  selectors all resolve; every emitter has a switch case. Added coverage for
  all destructive paths: clear-history, reset-tracker, scoped
  reset-appearance (profile survives, theme resets).
  **Fourth audit pass:** every settings UI key exists in `DEFAULT_SETTINGS`
  (no dead controls); habit + goal **create/edit-save** now covered by
  integration tests (CRUD complete); service worker upgraded to
  **stale-while-revalidate** — pure cache-first would pin clients to stale
  assets forever because a no-build app has no hash busting.

---

## 4. Working agreements

- No commits/pushes/PRs unless the user asks (edits only, per standing instruction).
- Line endings stay LF (already normalized).
- Keep the app dependency-free at runtime (Chart.js vendored; dev-deps only for lint/tests).
- Every phase leaves the app loadable as static files from `monster/`.
