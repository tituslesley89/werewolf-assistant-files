# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

Werewolf Assistant is a static web app for the moderator of an in-person Werewolf game. It tracks
players and roles, guides the moderator through each night, builds balanced decks, and shares a deck
guide with players through a QR code. There is no backend. Everything is kept in `localStorage`.

**Phones are the main device.** Design for a 320–430px wide touch screen first. Touch targets are at
least 44px, common actions take as few taps as possible, and nothing scrolls sideways.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Unit and component tests (Vitest) |
| `npx vitest run tests/unit/night.test.ts` | One test file (`-t "name"` for one test) |
| `npm run test:e2e` | Builds the app, then tests it at two phone sizes (Playwright) |
| `npm run test:mutation` | Mutation tests (StrykerJS), incremental, about a minute from scratch |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run typecheck` | `vue-tsc` |
| `npm run knip` | Unused files, exports and dependencies |
| `npm run duplicates` | Copy-pasted code (jscpd) |
| `npm run check` | All of the above except mutation tests. Run before finishing any change |

A new machine needs `npx playwright install chromium` once before the browser tests.

## Working style

- **Use TDD.** Write a failing test, make it pass, then tidy up. Reproduce a bug in a test first.
- Put rules and calculations in `src/domain` as pure functions, where they are quick to test. Pass
  randomness in as an argument (see `buildDeck`).
- After changing `src/domain`, `src/services` or `src/store`, run the mutation tests and look at the
  survivors. The run fails below 75%.
- Code follows the Airbnb style. Prefer clear names to comments: a lint rule in
  `eslint-rules/few-comments.js` allows two comments per file.

## Architecture

Vue 3 (`<script setup>`), TypeScript, Vuetify 4, Vite. TypeScript stays on 6.x and ESLint on 9.x
until `typescript-eslint` and `eslint-config-airbnb-extended` support newer versions.

- `src/domain/`: pure game logic with no Vue and no storage.
  - `roles.ts` is the single source of truth for roles: text, team, balance, complexity and what the
    role does at night. The picker, night wizard, deck builder and deck guide all read from it.
  - `night.ts` works out who wakes, what an inspection reveals and the suggested result of a night.
  - `deck.ts` builds, resizes, scores, encodes and decodes decks.
- `src/store/game.ts`: the one reactive game (`useGame()`), saved to `localStorage` on every change.
- `src/services/storage.ts`: the only code that touches `localStorage`.
- `src/views/`: one file per route. `src/components/`: shared pieces.
- `tests/`: `unit`, `components` and `e2e`, with shared builders in `tests/builders.ts`.

### Adding a role

Add an entry to the catalogue in `src/domain/roles.ts`. Give `night.order` a unique value. If the role
wakes up, its `picks` use an existing `effect`. A new kind of effect also needs handling in
`resolveNight` and a verb in `NightPicks.vue`. Set `houseRule: true` when the rules are not standard,
which keeps the role out of suggested decks and tells players to ask the moderator.

## Things that are easy to break

- **Bottom toolbar.** `tests/e2e/toolbar.spec.ts` checks that the last player can scroll clear of the
  toolbar and that the whole toolbar is visible on phones. Use `BottomBar.vue`, which reserves its own
  space and respects the phone's safe area. Do not add fixed margins.
- **Role IDs are permanent.** They are stored in saved games and in QR links. Rename `name`, not the key.
- **Players store `roleId`, never a role object.** Comparing copied role objects caused repeated roles
  in the night menu. `normalisePlayer` still reads the old format, so keep it.
- **Never leak secrets.** The deck link holds cards only, never names. It uses `startingCards`, so a
  player who was turned into a werewolf during the game is not revealed. Dead roles are still called at night.
- **Anything shown to players covers the whole screen.** The QR panel is `fullscreen` so the roster behind
  it stays hidden. `tests/e2e/deck.spec.ts` checks this.
- **The wizard only suggests.** The moderator confirms every death and role change in the summary.
- **Links use hash routes** (`#/deck?cards=werewolf-2.seer`). GitHub Pages returns a 404 for any other path.
- **The store watcher runs in a detached `effectScope`.** Otherwise saving stops when the first screen closes.

## Deployment

The site is served from a separate repository, expected at `../werewolf-assistant`, under
`/werewolf-assistant/`. Run `./cp_assets.sh`, then commit and push in that repository. The script runs
the build itself and leaves the old site alone if anything is wrong with it. It expects the build in
`dist/js` and `dist/css`, which `vite.config.ts` sets up. `tests/unit/deploy.test.ts` covers the script.
Only deploy when asked.
