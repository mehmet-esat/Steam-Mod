# Steam library DOM — spike findings (2026-11-15, Steam client with Millennium 3.6.3)

Raw captures of the owned-game (RDR2, 1174180) page fragments: `native-html.json`.

## (a) Detecting a shortcut page
- Plugin frontend runs in `SharedJSContext`. Globals: `appStore`, `appDetailsStore`, `SteamUIStore`, `g_PopupManager`, `SteamClient`, `SP_REACT`, `SP_REACTDOM` (has `createRoot`, `createPortal`).
- Library window document: `g_PopupManager.GetExistingPopup('SP Desktop_uid0').m_popup.document`. Iterate `GetPopups()` to also catch other desktop windows.
- Current route: the details page root is `.AppDetailsMain`. App id is in the URL path `/library/app/<id>` (`SteamUIStore.Navigate('/library/app/<id>')` navigates). Detect via `appStore.GetAppOverviewByAppID(id)`: shortcut ⇔ `app_type === 1073741824` (also `BIsModOrShortcut()`).
- Shortcut app ids are large unsigned numbers, e.g. CoD MW = 3499046290.

## (b) The "Steam dışı…" notice
`.ColumnContainer > .LeftColumn > .AppDetailsSection > .Panel > .Body` with text "Steam dışı bir mod ya da kısayol…". Hide its `.AppDetailsSection` ancestor.

## (c) Mount points (shortcut page)
- Stats: `.PlayBar .StatusAndStats .GameStatsSection` exists but is **empty** for shortcuts → render our `GameStat`s into it (two PlayBar instances exist: sticky header + in-page; use both or the in-page one under `.Container.InPage`).
- Links row: owned page has `.AppDetailsSection.LinksSection > .Panel > .Body.LinksSectionBody > .Links > .LinkInner > .Anchor > .Link > .Text`, placed right after the in-page PlayBar container, before `.ColumnContainer`. Shortcut page lacks it → insert before `.ColumnContainer`.
- Left column: `.ColumnContainer > .LeftColumn` (Aktivite section goes here, after hiding the notice).
- Right column: `.ColumnContainer > .RightColumn` contains `.SeekTarget > .AppDetailsSection` (Notlar, Kayıtlar…). Insert Başarımlar `.SeekTarget` as first child.

## (d) Native classes (webpack class modules)
Use `findClassModule(m => m.<key>)` from `millennium`, class = `mod[key]` (hashed) + the semantic name.
- Play bar module (`m.GameStat && m.PlayBarLabel`): `GameStatsSection, GameStat, GameStatIcon, GameStatRight, PlayBarLabel, PlayBarDetailLabel, AchievementSVG`. LastPlayed/Playtime variants live in a second module with `LastPlayed, LastPlayedInfo, Playtime, PlaytimeIcon` (find by `m.LastPlayedInfo`).
- Section module (`m.AppDetailsSection && m.RightColumnSection`): `AppDetailsSection, RightColumnSection, Body, Highlight`.
- Header module (`m.SectionHeader && m.LabelText`): `SectionHeader, PadLeft, Label, LabelText`.
- Links module (`m.LinksSectionBody`): `LinksSection, LinksSectionBody, Links, LinkInner, Anchor, Link, Text`.
- Achievements module (`m.UnlockedLabel`): `HighlightDiv, UnlockedLabel, UnlockedLabelPercent, ProgressRow, ProgressBar, Featured, Icon, TextSection, Name, Desc, IconRow, Remainder, RemainderText, Clickable`.
- Activity module (`m.AppActivityDay`): `AppActivityDay, AppActivityDate, Rule, Event, PartnerEvent, PartnerEventType, PartnerEventMediumImage_Container, PartnerEventMediumImage_Image, PartnerEventMediumImage_TextColumn, PartnerEventMediumImage_Title, PartnerEventMediumImage_Summary, MediumImageContainer`.
- Columns module (`m.ColumnContainer && m.SeekTarget`): `LeftColumn, RightColumn, SeekTarget`.
- Native GameStat markup:
  `<div class="GameStat LastPlayed Panel"><div class="GameStatRight"><div class="PlayBarLabel">Son Oynama</div><div class="PlayBarDetailLabel LastPlayedInfo">26 Nis</div></div></div>`
  Playtime has a `GameStatIcon PlaytimeIcon` svg before `GameStatRight`.

## (e) Overview fields for shortcuts
`minutes_playtime_forever` = 0 and `appDetails.nPlaytimeForever` = 0 for all shortcuts: **Steam does not track shortcut playtime.** `rt_last_time_played` / `rt_last_time_locally_played` ARE set (e.g. Potato Please).
→ Playtime must be tracked by the plugin: `SteamClient.GameSessions.RegisterForAppLifetimeNotifications(cb)` gives start/stop per app id.

## (f) Exe / start dir
`appDetailsStore.GetAppDetails(id)` → `strShortcutExe` (quoted), `strShortcutStartDir` (trailing backslash). Use the start dir for the size; fall back to the exe's folder.
