# Native Shortcuts

A [Millennium](https://steambrew.app) plugin that makes the library pages of non-Steam games look like the pages of games you own. Everything it shows is local: nothing is sent to your Steam profile, your friends or Valve. The interface is in Turkish.

## Why

A shortcut added to Steam as a non-Steam game gets an almost empty page with a notice about it being a shortcut. This plugin hides the notice and fills the page with the information an owned game would have.

## Features

- **Stats bar.** Required space, last played, play time and achievement progress, next to the Play button. Steam does not track play time for shortcuts, so the plugin counts it itself.
- **Links row.** Store page, community hub, discussions and guides of the matching Steam game.
- **Activity.** News of the matching game, with images.
- **Achievements.** A panel and a full list. Entries are marked by hand and stored with their date. They are personal notes, not real Steam achievements.
- **Trading cards panel and a cloud status entry**, in the style of the original page.
- **Matching.** The shortcut's name is matched to a Steam game automatically. You can also search for the game yourself or remove the match.
- **Missing artwork.** Covers, hero images, logos and icons can be filled from SteamGridDB with your own API key.

## Safety rules

- Pages of games you really own are never touched.
- If the plugin hits an error, it removes its own interface and leaves Steam's original page.
- Folder size calculation is capped, so a shortcut that points to a very large folder cannot freeze Steam.
- A damaged state file is backed up, and the plugin starts from an empty state.

## Requirements

- Windows with Steam
- Millennium 3.6.3 or a compatible version
- [Bun](https://bun.sh) to install dependencies and run the tests

## Build

```powershell
bun install
bun run build
```

Then enable **Native Shortcuts** in Steam under Millennium, Plugins.

| Command | Purpose |
| --- | --- |
| `bun run dev` | Rebuilds when files change |
| `bun run build` | Builds the plugin |
| `bun run release` | Builds a release package |
| `bun run typecheck` | Checks types |
| `bun test` | Runs the unit tests |

## Settings

| Setting | Meaning |
| --- | --- |
| SteamGridDB API key | Optional. Needed only for filling in artwork |
| Fill artwork now | Looks up missing artwork for all non-Steam games |
| Reset all data | Deletes matches, achievements and play times |

## Architecture

| Path | Responsibility |
| --- | --- |
| `backend/main.lua` | Thin input and output layer: HTTP requests, state file, folder size |
| `frontend/core/` | Pure logic without Steam dependencies: matching, parsing, formatting, state. Covered by unit tests |
| `frontend/steam/` | Access to Steam's own objects, class names and page structure |
| `frontend/ui/` | React components |
| `docs/notes/steam-dom.md` | Findings about the structure of the Steam library page |

## Network access

The plugin uses public Steam endpoints for search, store details, news and achievement lists, and SteamGridDB for artwork. Requests are made by the Lua backend.

## Limitations

- Millennium has no official hook for the library details page, so a Steam update can change the structure this plugin relies on.
- Friends who play the game are not shown, because Steam does not provide that for shortcuts.
- This project is not affiliated with Valve.
