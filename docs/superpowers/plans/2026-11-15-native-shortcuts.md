# Native Shortcuts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Millennium plugin that makes non-Steam shortcut pages in the Steam library look like owned-game pages (stats bar, tabs, news, local achievements).

**Architecture:** Lua backend is a thin I/O layer (HTTP proxy, state file, folder size). All logic (matching, parsing, formatting, achievement state) lives in pure TS modules under `frontend/core/` with `bun test` unit tests. React components under `frontend/ui/` are mounted into the library details page of shortcut apps by `frontend/steam/page.ts`. Its selectors come from a live spike (Task 1).

**Tech Stack:** Millennium v3.6.3, `@steambrew/starlight` ^1.1.3, Bun 1.4.4, React (Steam's), LuaJIT backend.

**Spec:** `docs/superpowers/specs/2026-11-15-native-shortcuts-design.md`

## Global Constraints
- UI copy is Turkish, matching Steam's labels: `GEREKLİ ALAN`, `SON OYNAMA`, `OYNAMA SÜRESİ`, `BAŞARIMLAR`, `AKTİVİTE`, `Mağaza Sayfası`, `Topluluk Merkezi`, `Tartışmalar`, `Rehberler`, `Başarımlarımı Görüntüle`, `Hepsini aç`, `Hepsini kapat`, `Steam oyunu seç`, `Eşleştirmeyi kaldır`.
- Never touch pages of real (owned) apps. Never write any file outside the plugin's own data file.
- Any exception in page code → unmount our UI and leave Steam's original page as-is.
- Network only via backend `http_get` to: store.steampowered.com, api.steampowered.com, steamcommunity.com. No keys.
- Cache TTLs: news 6h, achievement schema 7d, appdetails 7d, folder size 24h.
- Plugin id `com.mehme.nativeshortcuts`, name `Native Shortcuts`.

## Review Focus
1. Shortcut whose exe folder is huge or a drive root (e.g. `C:\`) → size calc must be capped (stop after 200k files, show `—`), never freeze Steam.
2. Matched game with zero achievements or no news → panels hidden, not empty boxes or errors.
3. Name that matches nothing (`ac1`, `tlou1`) → no auto match, page shows only the stats bar and a `Steam oyunu seç` button.
4. Corrupt or missing state JSON → start from empty state, keep a `.bak` of the corrupt file, never crash.
5. Navigating rapidly between shortcut, real game and shortcut → exactly one injected UI instance, no leftovers on real game pages.

Tests for 1–4 are in Tasks 3, 4, 5 and 2. Item 5 is checked manually in Task 9.

---

### Task 1: Scaffold + live spike of the library page

**Files:**
- Create: `millennium.toml`, `package.json`, `tsconfig.json`, `frontend/tsconfig.json`, `backend/main.lua`, `frontend/index.tsx`, `.gitignore`
- Create: `docs/notes/steam-dom.md` (spike findings)

**Interfaces:**
- Produces: a buildable, installable plugin skeleton; `docs/notes/steam-dom.md` documenting (a) how to detect the shortcut details page, (b) the DOM node/class of the "Steam dışı…" notice, (c) mount points for stats bar, tabs, left column and right column, (d) Steam class names (or webpack module path) for the native stats-bar / panel look, (e) which `appStore` overview fields exist for a shortcut (expected `minutes_playtime_forever`, `rt_last_time_played`, `BIsModOrShortcut()`), (f) how to get the shortcut's exe/start dir (`appDetailsStore` or `SteamClient.Apps`).

- [ ] **Step 1:** Copy the PluginTemplate layout. Set `[plugin]` id/name from Global Constraints. Keep `[backend]` and `[frontend]`, drop `[webkit]`. `output_path = "auto"`. `.gitignore`: `node_modules/`, `.millennium/`, `dist/`.
- [ ] **Step 2:** `bun install` then `bun run build`. Expected: build succeeds and the plugin appears in Steam → Millennium → Plugins. The user enables it once.
- [ ] **Step 3:** Spike. Enable CEF remote debugging (`.cef-enable-remote-debugging` in the Steam root, restart Steam, needs the user's OK). Open a shortcut page (Call of Duty: Modern Warfare) and an owned page (Red Dead Redemption 2) over CDP `127.0.0.1:8080`. Record (a)–(f) in `docs/notes/steam-dom.md`. Remove the debug file when done.
- [ ] **Step 4:** Commit `chore: scaffold plugin and document Steam library DOM`.

### Task 2: State store (pure)

**Files:** Create `frontend/core/state.ts`, Test `frontend/core/state.test.ts`

**Interfaces:**
- Produces:
  - `type State = { version: 1; matches: Record<string, number>; unlocked: Record<string, Record<string, number>>; cache: Record<string, { t: number; v: unknown }> }`
  - `emptyState(): State`
  - `parseState(raw: string | null): { state: State; corrupt: boolean }`
  - `toggleAch(s: State, shortcutId: number, key: string, now: number): State`
  - `setAll(s: State, shortcutId: number, keys: string[], unlocked: boolean, now: number): State`
  - `unlockedCount(s: State, shortcutId: number, keys: string[]): number`
  - `cacheGet<T>(s: State, k: string, ttlMs: number, now: number): T | undefined`, `cachePut(s: State, k: string, v: unknown, now: number): State`
  - `setMatch(s: State, shortcutId: number, appId: number | null): State`

- [ ] **Step 1: Tests:** `parseState(null)` → empty, not corrupt. `parseState("{bad")` → empty, `corrupt: true`. Toggle twice → key removed. `setAll(..., true, 1000)` keeps existing timestamps and adds `1000` for new ones. `unlockedCount` ignores keys not in `keys`. `cacheGet` with expired entry → `undefined`. `setMatch(s, id, null)` deletes.
- [ ] **Step 2:** `bun test frontend/core/state.test.ts`. Expected FAIL (module missing).
- [ ] **Step 3:** Implement immutably (return new objects).
- [ ] **Step 4:** Tests pass. Commit `feat: achievement/match state store`.

### Task 3: Backend I/O

**Files:** Modify `backend/main.lua`

**Interfaces:**
- Produces (`---@ffi` functions, callable from frontend as `backend.<name>`):
  - `http_get(url: string) -> string`: JSON `{"status":n,"body":"..."}`. Rejects hosts not in the Global Constraints allow-list with status 0.
  - `read_state() -> string`: file contents or `""`.
  - `write_state(json: string) -> boolean`: atomic write (temp + rename). `backup_state()` copies the current file to `state.json.bak`.
  - `folder_size(path: string) -> number`: bytes, or `-1` if the path is missing, is a drive root, or the walk exceeds 200000 files.
- Data file: `<plugin dir>/data/state.json` (create `data/` on load).

- [ ] **Step 1:** Implement. Lua JSON via `cjson` (fall back to `json` if `require` fails).
- [ ] **Step 2:** Verify from the frontend console (temporary `console.log` in `index.tsx`): `http_get("https://store.steampowered.com/api/storesearch/?term=portal&l=turkish&cc=TR")` → status 200. `http_get("https://example.com")` → status 0. `folder_size("C:\\")` → -1. Remove the log.
- [ ] **Step 3:** Commit `feat: backend http/state/size ffi`.

### Task 4: Formatting + name matching (pure)

**Files:** Create `frontend/core/format.ts`, `frontend/core/match.ts`, tests beside them.

**Interfaces:**
- `formatPlaytime(minutes: number): string`: `0` → `""` (hidden), `45` → `45 dakika`, `3654` → `60,9 saat` (one decimal, comma, matching Steam TR).
- `formatLastPlayed(rt: number, now: number): string`: today → `Bugün`, yesterday → `Dün`, same year → `26 Nis`, other year → `26 Nis 2024`, `0` → `""`.
- `formatBytes(n: number): string`: `-1` → `—`, `128352000000` → `119,53 GB`, MB under 1 GB.
- `normalizeName(s: string): string`: lowercase, strip ™®©, punctuation→space, collapse spaces, roman ↔ digit is NOT applied.
- `pickBestMatch(name: string, results: {id:number; name:string; type?:string}[]): number | null`: exact normalized equality first, then a result whose normalized name starts with the normalized query and differs by ≤ 12 chars. Skip `type` ≠ `app`. Otherwise `null`.

- [ ] **Step 1: Tests** with those exact values, plus `pickBestMatch("ac1", [{id:1,name:"Assassin's Creed"}])` → `null`, `pickBestMatch("Call of Duty: Modern Warfare", [{id:2000950,name:"Call of Duty®: Modern Warfare®"}])` → `2000950`.
- [ ] **Step 2–4:** Fail, implement, pass. Commit `feat: formatting and name matching`.

### Task 5: Steam data parsing (pure)

**Files:** Create `frontend/core/achievements.ts`, `frontend/core/news.ts`, tests, and fixtures `frontend/core/__fixtures__/achievements-<appid>.html` (saved real page) and `news-<appid>.json`.

**Interfaces:**
- `type Ach = { key: string; name: string; desc: string; icon: string; iconGray?: string }`
- `parseAchievementsHtml(html: string): Ach[]`: key = icon file stem or name slug if unique. Returns `[]` for a page without achievements.
- `type NewsItem = { gid: string; title: string; url: string; date: number; summary: string; image?: string }`
- `parseNews(json: string, max = 5): NewsItem[]`: strips BBCode/HTML from `contents`, summary ≤ 200 chars. `image` = first `{STEAM_CLAN_IMAGE}`/`img` URL, with `{STEAM_CLAN_IMAGE}` → `https://clan.akamai.steamstatic.com/images`.

- [ ] **Step 1:** Fetch real fixtures once (any public game with achievements and news, e.g. 1174180 RDR2) and save them.
- [ ] **Step 2: Tests:** fixture → non-empty array with name/desc/icon all non-empty. Empty HTML → `[]`. News fixture → ≤ 5 items, no `[` BBCode or `<` tags in summaries.
- [ ] **Step 3–4:** Implement, pass. Commit `feat: achievements and news parsing`.

### Task 6: Data service

**Files:** Create `frontend/steam/api.ts`

**Interfaces:**
- Consumes: Task 2 state fns, Task 3 ffi, Task 4/5 parsers.
- Produces:
  - `loadState(): Promise<State>` / `saveState(s: State): Promise<void>` (single in-memory copy, writes debounced 300 ms; on `corrupt` calls `backup_state` first)
  - `searchSteam(term: string): Promise<{id:number;name:string;type?:string;img?:string}[]>` (storesearch)
  - `resolveMatch(shortcutId: number, displayName: string): Promise<number | null>` (stored match, else auto via `pickBestMatch` and persist)
  - `getAchievements(appId: number): Promise<Ach[]>` (cached 7d)
  - `getNews(appId: number): Promise<NewsItem[]>` (cached 6h)
  - `getFolderSize(shortcutId: number, dir: string): Promise<number>` (cached 24h)
  - `subscribe(fn: () => void): () => void` (UI re-render on state change)
- [ ] **Step 1:** Implement. Manual check via console in Task 9.
- [ ] **Step 2:** Commit `feat: data service with caching`.

### Task 7: UI components

**Files:** Create `frontend/ui/StatsBar.tsx`, `TabsRow.tsx`, `ActivityFeed.tsx`, `AchievementsPanel.tsx`, `AchievementsModal.tsx`, `MatchDialog.tsx`, `frontend/ui/styles.css`

**Interfaces:**
- Consumes: Task 6 API, Task 4 formatters, class names from `docs/notes/steam-dom.md`.
- Props (all take `shortcutId: number`; plus):
  - `StatsBar { overview, dir }`: hides each stat whose formatted value is `""`. Achievements stat only when the list is non-empty.
  - `TabsRow { appId }`: opens `steam://openurl/https://store.steampowered.com/app/<id>`, `…steamcommunity.com/app/<id>`, `/discussions/`, `/guides/`.
  - `ActivityFeed { appId }`: date headings (`2 HAZİRAN`), image left, title + summary. Click → steam://openurl.
  - `AchievementsPanel { appId }`: `x/y (%n)`, bar, latest unlocked name/desc, 12 icons + `+N`, `Başarımlarımı Görüntüle` → modal. All unlocked → `Tüm başarımları kazandınız!`
  - `AchievementsModal { appId, onClose }`: list with gray icon when locked, click toggles, unlock date shown, `Hepsini aç` / `Hepsini kapat`.
  - `MatchDialog { displayName, onClose }`: search box prefilled with the name, results with capsule image, `Eşleştirmeyi kaldır`.
- [ ] **Step 1:** Implement with Steam's own classes where documented, `styles.css` for the rest (prefix all classes `ns-`).
- [ ] **Step 2:** `bun run build` succeeds. Commit `feat: page components`.

### Task 8: Page injection

**Files:** Create `frontend/steam/page.ts`. Modify `frontend/index.tsx`.

**Interfaces:**
- Consumes: Task 1 notes, Task 7 components.
- Produces: `startInjector(): () => void`. It watches the library window (popup created + MutationObserver, throttled to animation frames). On a shortcut details page it hides the notice (class `ns-hidden`) and mounts one React root per mount point keyed by `shortcutId`. When leaving or switching to a non-shortcut app it unmounts all roots and unhides. Each mount is wrapped in an error boundary that unmounts and unhides on error.
- [ ] **Step 1:** Implement. `index.tsx`: `definePlugin` calls `startInjector()`. Settings content: a short Turkish description and a `Tüm verileri sıfırla` button.
- [ ] **Step 2:** Build. Commit `feat: inject UI into shortcut library pages`.

### Task 9: End-to-end check in Steam

- [ ] **Step 1:** Restart Steam UI. On Call of Duty: Modern Warfare: notice gone, stats bar shows playtime, last played and size. Auto-match works (or `Steam oyunu seç` → pick 2000950). News and achievements appear. Toggling an achievement survives a Steam restart.
- [ ] **Step 2:** On `ac1` (no match): only the stats bar + `Steam oyunu seç`, no empty panels.
- [ ] **Step 3:** RDR2 page unchanged. Rapidly switch CoD → RDR2 → CoD → Black Mesa: no duplicate or leftover UI.
- [ ] **Step 4:** Corrupt `state.json` by hand → plugin starts empty and `state.json.bak` exists.
- [ ] **Step 5:** `bun test` all green. Commit `chore: verified in Steam`.
