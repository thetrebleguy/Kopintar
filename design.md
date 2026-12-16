# KOPINTAR DESIGN SYSTEM (design.md) — Cozy Pixel Study Cafe OS

## 1. Core Aesthetic & Philosophy
- *Concept:* A minimalist, airy desktop OS mockup set inside a cozy pixelated coffee shop (inspired by LifeAt.io, Sharlene Yap, and classic Windows-95 / 16-bit desktop ergonomics).
- *Canvas Philosophy:* Keep 70%+ of the animated pixel coffee shop wallpaper (`frontend/src/assets/theme1.gif`, rendered with `image-rendering: pixelated`) open and uncluttered. Never overcrowd the screen with multi-panel CSS grids or a redundant bottom taskbar.
- *Window Ergonomics:* Free-floating, compact (~80% scale, `max-w-[320px]`–`max-w-[410px]`) draggable windows with `position: fixed`, viewport boundary clamping, dynamic `z-index` focus stacking, generous spacing, and soft hairline dividers (`--cafe-divider`) instead of cluttered nested borders.

## 2. Strict Anti-Patterns (STRICTLY FORBIDDEN)
- *NO* pure black `#000000` borders or stark neon cyberpunk palettes.
- *NO* generic corporate SaaS gradients or multi-panel dashboard grid clutter.
- *NO* redundant bottom taskbar navigation; left-side desktop icons handle open/minimize/focus toggling alongside a minimal top-right status pill.
- *NO* ASCII arrow text (such as `.-->`) in UI flows—use connected milestone timelines with numbered nodes, progress lines, and pixel icons.

## 3. Switchable Theme Tokens (CSS Variables in `frontend/src/index.css`)
All components read theme variables from `[data-theme="..."]`:

### Default — Morning Latte (`morning-latte`)
- *Canvas Background (`--cafe-bg`):* `#F4EBD9` (Warm Parchment)
- *Window Surface (`--cafe-surface`):* `#FFFDF8` (Milk Cream) & Muted Surface `#EFE5D3`
- *Title Bar (`--cafe-titlebar` / `--cafe-titlebar-active`):* `#E8DAC1` / `#4A7C59` (`#FFFDF8` text)
- *Border & Hard Offset Shadow (`--cafe-border` / `--cafe-shadow-color`):* `2px solid #2D241E` with `4px 4px 0px #2D241E`
- *Primary & Secondary Accents:* Matcha Green `#4A7C59` (hover `#3B6347`, tint `#E9F3EC`) & Terracotta `#D97736` (hover `#B85F24`, tint `#FCEFE4`)
- *Primary / Muted Ink:* `#2D241E` / `#6B5B4E`

### Rainy Matcha (`rainy-matcha`)
- *Canvas / Surface:* `#DCE6DA` / `#F6FAF4` (Misty Garden Matcha Cream)
- *Border & Shadow:* `#1F2D24` with `4px 4px 0px #1F2D24`
- *Atmosphere:* Cool sage filter over `theme1.gif` + animated pixel rain streaks (`animate-pixel-rain`).

### Midnight Espresso (`midnight-espresso`)
- *Canvas / Surface:* `#1D1613` / `#2B211C` (Warm Dark Roast)
- *Border & Shadow:* `#D6C3AA` with `4px 4px 0px #0D0907`
- *Ink & Accents:* `#F4EBD9` / `#C2AF9B`, Matcha `#5C986E`, Terracotta `#E08243`
- *Atmosphere:* Dimmed late-night roast filter with warm radial lamp vignette over `theme1.gif`.

## 4. Typography
- *Headers, Window Titles & Pixel Badges (`--font-pixel`):* `Silkscreen` (uppercase, crisp retro OS labels)
- *Countdown Timer, Clock & Numeric Readouts (`--font-vt`):* `VT323` with `tabular-nums`
- *Primary UI & Body Text (`--font-sans`):* `Plus Jakarta Sans` (highly legible body copy, notes, and inputs)
- *Code / Technical Monospace (`--font-mono`):* `JetBrains Mono`

## 5. OS Shell, Desktop Icons & Screen Architecture
Keep OS primitives separated from feature screens:

- **OS Shell (`frontend/src/os/`)**:
  - `RetroWindow.tsx`: Reusable `position: fixed` window with pointer-drag title bar (`onPointerDown` / `onPointerMove` / `onPointerUp`), pixel icon, minimize (`_`), and close (`×`) buttons, `2px solid` border, and `4px 4px 0px` hard offset shadow.
  - `DesktopShortcuts.tsx`: Frameless 16-bit / Windows-95 style 24×24 SVG pixel icons (`PixelIcons.tsx`) floating directly on the desktop with drop shadows, pixel labels, and open (matcha) / minimized (terracotta) indicator dots.
    - *Lobby Icons (6):* `Check-In` (CRT monitor with coffee cup), `Profile` (Win95 ID badge), `Notes` (yellow notepad + pencil), `Radio` (cassette boombox), `Theme` (painter's palette cycling themes), `AI Log` (blue 3.5" floppy disk with bar chart).
    - *Focus Lock Icons (3):* Auto-hides `Check-In`, `Profile`, `Theme`, and `AI Log`, leaving only `Timer`, `Radio`, and `Notes`.
  - `StatusPill.tsx`: Minimal floating top-right badge showing active mode (`LOBBY` / `FOCUS` / `CHECKOUT`), active countdown during Focus mode, and live `VT323` clock.
  - `CafeBackdrop.tsx`: Full-screen `theme1.gif` wallpaper with theme-reactive lighting and rain overlay.
  - `DesktopShell.tsx`: Coordinates Lobby, Focus Lock, and Checkout modes, window z-index stacking, and timer state.

- **Lobby Screen (`frontend/src/screens/lobby/`)**:
  - `CheckInWindow.tsx` (only window open by default in Lobby):
    - *Step 1 — Check-In:* Task title, `+ Attach PDF` with a removable file chip directly below the input, optional quick note input, study category pills, Energy & Tension pixel sliders, drink selector, and `"Brew Session Plan →"`.
    - *Step 2 — Session Recipe Preview:* Connected 2-stage milestone header (`Check-In` → `Recipe`), LinUCB AI recommendation banner (recommended duration with `-5m` / `+5m` overrides and audio strategy), and a vertical connected milestone timeline with numbered/flag nodes where steps can be edited inline, reordered (`↑` / `↓`), deleted, or added before clicking `"Enter Focus Session →"`.
  - `ProfileWindow.tsx`: Cafe guest card, cups brewed metric, and current drink order.
  - `AILogWindow.tsx`: Trace log of brewed LinUCB recommendations (duration, arm index, audio strategy, and context summary).

- **Focus & Checkout Screens (`frontend/src/screens/focus/`)**:
  - `TimerStepsWindow.tsx`: Opens centered in Focus Lock mode with `VT323` countdown, slim pixel progress bar, interactive study steps checklist, and hydration guidance.
  - `CafeRadioWindow.tsx` & `QuickNotesWindow.tsx`: Start minimized on Focus entry (accessible via their left desktop icons) and can be popped open and dragged freely around the workspace.
  - `QuizCheckoutWindow.tsx`: Opens on session end as a cafe receipt with flow rating, topic recall check, takeaway input, and actions to return to Lobby or start another sprint.

- **Register Screen (`frontend/src/screens/register/`)**:
  - `RegisterScreen.tsx`: Placeholder scaffold reserved for future guestbook / registration integration.
